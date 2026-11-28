/**
 * Packs as files, in and out of the Studio (docs/PACK_STUDIO.md M4.8, D26):
 * the zip's layout, and importing a pack file or a zip back into a draft,
 * losslessly or not at all. The zip format itself is the Studio adapter's
 * (tests/studio/pack_zip.test.ts); here an archive is a plain map of files.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

import {
  createOwnCard,
  previewBundle,
  PREVIEW_AUTHOR,
  DRAFT_LICENSE,
  draftLicense,
  draftFromPack,
  exportDraftArchive,
  exportDraftBundle,
  packRoot,
  planRelease,
  putContent,
  readPackArchive,
  readPackArchiveFiles,
  readPackReadme,
  zipReadme,
  PACK_README_MAX_BYTES,
  draftToRawPack,
  gameTarget,
  type FirstPartyPack,
  type PackArchive,
} from '@/domains/authoring'
import type { ContentPackManifest, PackSnapshot } from '@/domains/content/model'
import { readPackBundle } from '@/domains/content/services/pack_bundle_file'
import { computePackContentHash } from '@/domains/content/services/pack_snapshot_builder'
import { CONTENT_LIMITS } from '@/domains/content/validation/content_limits'
import { createFileContentProvider } from '../../scripts/lib/file_content_provider'

const ROOTS = { base: path.resolve('content'), tutorial: path.resolve('content/tutorial') }
const LEDGER = path.resolve('tests/content/fixtures/packs/gilded_ledger')

function firstParty(): FirstPartyPack[] {
  return Object.values(ROOTS).map((root) => ({
    manifest: JSON.parse(readFileSync(path.join(root, 'manifest.json'), 'utf8')) as ContentPackManifest,
    provider: createFileContentProvider(root),
  }))
}

/** Every file under a folder, by its path below `prefix`. */
function folderFiles(root: string, prefix: string): Record<string, string> {
  const files: Record<string, string> = {}
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else files[`${prefix}${path.relative(root, full).split(path.sep).join('/')}`] = readFileSync(full, 'utf8')
    }
  }
  walk(root)
  return files
}

function archiveOf(files: Record<string, string>): PackArchive {
  return {
    names: Object.keys(files),
    read: vi.fn(async (names: readonly string[], maxBytes: number) => Object.fromEntries(names.map((name) => {
      if (new TextEncoder().encode(files[name]).byteLength > maxBytes) throw new Error(`${name} too large`)
      return [name, files[name]]
    }))),
  }
}

async function ledger(): Promise<PackSnapshot> {
  return readPackArchive(archiveOf(folderFiles(LEDGER, 'gilded_ledger/')), 'gilded_ledger.zip')
}

describe('reading a pack from an archive', () => {
  it('finds the pack wherever its manifest is, and reads only what the manifest lists', async () => {
    const files = {
      ...folderFiles(LEDGER, 'DDDnD-packs-main/packs/gilded_ledger/'),
      'DDDnD-packs-main/README.md': '# packs',
      'DDDnD-packs-main/packs/gilded_ledger/README.md': '# ledger',
      'DDDnD-packs-main/packs/gilded_ledger/notes/unlisted.json': '{"not": "content"}',
    }
    const archive = archiveOf(files)
    const snapshot = await readPackArchive(archive, 'repo.zip')
    expect(snapshot.manifest.id).toBe('gilded_ledger')
    // Two passes: the manifest under the manifest limit, then the listed files under the file limit
    const [first, second] = vi.mocked(archive.read).mock.calls
    expect(first).toEqual([['DDDnD-packs-main/packs/gilded_ledger/manifest.json'], CONTENT_LIMITS.max_manifest_bytes])
    expect(second[1]).toBe(CONTENT_LIMITS.max_file_bytes)
    expect(second[0]).not.toContain('DDDnD-packs-main/packs/gilded_ledger/notes/unlisted.json')
    expect(second[0].some((name) => name.endsWith('README.md'))).toBe(false)
    expect(vi.mocked(archive.read).mock.calls).toHaveLength(2)
  })

  it('refuses an archive with no pack, or with several', () => {
    expect(() => packRoot(['README.md'], 'a.zip')).toThrow(/no manifest\.json/)
    expect(() => packRoot(['a/manifest.json', 'b/manifest.json'], 'a.zip')).toThrow(/holds 2 packs/)
    expect(packRoot(['manifest.json', 'cards/x-v1.json'], 'a.zip')).toBe('')
  })

  it('reports a listed file that is missing, as the game does', async () => {
    const files = folderFiles(LEDGER, '')
    const missing = Object.keys(files).find((name) => name.startsWith('cards/')) as string
    delete files[missing]
    await expect(readPackArchive(archiveOf(files), 'a.zip')).rejects.toThrow(/listed in the inventory but missing/)
  })
})

describe('a pack as a draft', () => {
  it('keeps everything, and counts its content as already released', async () => {
    const snapshot = await ledger()
    const result = draftFromPack(snapshot)
    if (!result.ok) throw new Error(result.problems.join('\n'))
    const { draft } = result
    expect(draft).toMatchObject({ kind: 'retelling', name: snapshot.manifest.name, prefix: 'gilded_ledger', version: '1.0.0' })
    expect(draft.homepage_url).toBe(snapshot.manifest.pack_homepage_url)
    // Released GPL-3.0-only; the Studio's own is GPL-3.0-or-later (ADR 0017), so the draft keeps it
    expect(draft.license).toBe('GPL-3.0-only')
    expect(draft.released?.license).toBe('GPL-3.0-only')
    expect(draft.released?.imported).toBe(true)
    expect(draft.released?.pack_id).toBe('gilded_ledger')
    expect(Object.keys(draft.content.scenarios)).toEqual(['ledger_payments_monolith'])
    expect(planRelease(draft)).toMatchObject({ since: '1.0.0', kind: 'unchanged' })
  })

  it('exports again as the same pack: same id, content, license and homepage', async () => {
    const snapshot = await ledger()
    const result = draftFromPack(snapshot)
    if (!result.ok) throw new Error(result.problems.join('\n'))
    const exported = await exportDraftBundle(result.draft, firstParty())
    if (!exported.ok) throw new Error(JSON.stringify(exported.issues))
    const again = await readPackBundle(exported.text, exported.file_name)
    expect(again.entities).toEqual(snapshot.entities)
    // The same pack to players: the game's identity is unchanged (N4)
    expect(again.content_hash).toBe(snapshot.content_hash)
    const keep = (manifest: ContentPackManifest) => ({
      id: manifest.id, version: manifest.version, name: manifest.name, description: manifest.description, kind: manifest.kind,
      license: manifest.license, authors: manifest.authors, homepage: manifest.pack_homepage_url, depends_on: manifest.depends_on, scenarios: manifest.scenarios,
    })
    expect(keep(again.manifest)).toEqual(keep(snapshot.manifest))
  })

  it('exports untouched as the very same pack: its identity, its order, and its files as written (N4)', async () => {
    // The ledger, rewritten the way an author might: its cards listed and offered out of id order, keys in their own order
    const files = folderFiles(LEDGER, '')
    const manifest = JSON.parse(files['manifest.json']) as ContentPackManifest
    manifest.content.cards = [...manifest.content.cards!].reverse()
    files['manifest.json'] = `${JSON.stringify(manifest, null, 2)}\n`
    for (const name of Object.keys(files).filter((file) => file.endsWith('.json') && file !== 'manifest.json')) {
      // Whitespace isn't kept (nor part of a pack's identity): every file is written the one way the Studio writes
      const { $schema, ...entity } = JSON.parse(files[name]) as Record<string, unknown>
      const fields = name.startsWith('cards/') ? Object.entries(entity).reverse() : Object.entries(entity)
      files[name] = `${JSON.stringify({ $schema, ...Object.fromEntries(fields) }, null, 2)}\n`
    }
    const sources = await readPackArchiveFiles(archiveOf(files), 'ledger.zip')
    const snapshot = await readPackArchive(archiveOf(files), 'ledger.zip')
    const result = draftFromPack(snapshot, { sources })
    if (!result.ok) throw new Error(result.problems.join('\n'))

    const exported = draftToRawPack(result.draft, gameTarget(firstParty()))
    expect(await computePackContentHash(exported)).toBe(snapshot.content_hash)
    expect(JSON.parse(exported.manifest_text).content.cards).toEqual(manifest.content.cards)
    expect(exported.manifest_text).toBe(files['manifest.json'])
    for (const [name, text] of Object.entries(sources.files)) expect(exported.files[name]).toBe(text)

    // A new card comes after the pack's own order
    const added = createOwnCard(result.draft, 'Reconcile Hourly')
    const listed = JSON.parse(draftToRawPack(added.draft, gameTarget(firstParty())).manifest_text).content.cards as string[]
    expect(listed.slice(0, -1)).toEqual(manifest.content.cards)
    expect(listed[listed.length - 1]).toBe(`${added.id}-v1.json`)
  })

  it('keeps the pack\'s own README for its zip, as written (N4)', async () => {
    const files = { ...folderFiles(LEDGER, 'gilded_ledger/'), 'gilded_ledger/README.md': '# The Gilded Ledger\n\nOur payments monolith, as a game.\n' }
    const archive = archiveOf(files)
    const readme = await readPackReadme(archive, 'ledger.zip')
    expect(readme).toBe(files['gilded_ledger/README.md'])
    const result = draftFromPack(await readPackArchive(archive, 'ledger.zip'), { readme })
    if (!result.ok) throw new Error(result.problems.join('\n'))
    expect(zipReadme(result.draft)).toBe('yours')
    const zip = await exportDraftArchive(result.draft, firstParty())
    if (!zip.ok) throw new Error(JSON.stringify(zip.issues))
    expect(zip.files['gilded_ledger/README.md']).toBe(readme)

    // None, or one too large to keep: the Studio writes its own
    const { 'gilded_ledger/README.md': _readme, ...bare } = files
    expect(await readPackReadme(archiveOf(bare), 'ledger.zip')).toBeUndefined()
    expect(await readPackReadme(archiveOf({ ...bare, 'gilded_ledger/README.md': 'x'.repeat(PACK_README_MAX_BYTES + 1) }), 'ledger.zip')).toBeUndefined()
    const written = draftFromPack(await readPackArchive(archiveOf(bare), 'ledger.zip'))
    if (!written.ok) throw new Error(written.problems.join('\n'))
    expect(zipReadme(written.draft)).toBe('written')
  })

  it('then compares the next export with what it imported', async () => {
    const result = draftFromPack(await ledger())
    if (!result.ok) throw new Error(result.problems.join('\n'))
    const card = Object.values(result.draft.content.cards)[0]
    const plan = planRelease(putContent(result.draft, 'cards', { ...card, cooldown_turns: (card.cooldown_turns ?? 0) + 1 }))
    expect(plan).toMatchObject({ since: '1.0.0', kind: 'play', suggested: '1.1.0' })
  })

  it('keeps a license other than the Studio\'s own', async () => {
    const snapshot = await ledger()
    const result = draftFromPack({ ...snapshot, manifest: { ...snapshot.manifest, license: 'GPL-3.0-only' } })
    if (!result.ok) throw new Error(result.problems.join('\n'))
    expect(result.draft.license).toBe('GPL-3.0-only')
    const exported = await exportDraftBundle(result.draft, firstParty())
    if (!exported.ok) throw new Error(JSON.stringify(exported.issues))
    expect((await readPackBundle(exported.text, exported.file_name)).manifest.license).toBe('GPL-3.0-only')
  })

  it('refuses what a draft can\'t hold, saying why', async () => {
    const snapshot = await ledger()
    const variant = (manifest: Partial<ContentPackManifest>) => draftFromPack({ ...snapshot, manifest: { ...snapshot.manifest, ...manifest } })
    const problems = (result: ReturnType<typeof draftFromPack>) => (result.ok ? [] : result.problems)
    expect(problems(variant({ kind: 'standalone', depends_on: [] }))).toEqual([expect.stringMatching(/standalone pack/)])
    expect(problems(variant({ depends_on: [...snapshot.manifest.depends_on, { pack_id: 'tutorial', version: '1.0.0' }] }))).toEqual([expect.stringMatching(/builds on "tutorial"/)])
    expect(problems(variant({ tutorials: [{ id: 'x', version: 1 }] }))).toEqual([expect.stringMatching(/tutorials/)])
    expect(problems(variant({ id: 'the_very_long_ledger_of_gilded_things' }))).toEqual([expect.stringMatching(/isn't one the Studio can keep/)])
    expect(problems(variant({ scenarios: [] }))).toEqual([expect.stringMatching(/scenarios aren't all offered/)])
  })

  it('refuses two versions of one piece of content', async () => {
    const snapshot = await ledger()
    const [cardPath, card] = Object.entries(snapshot.entities).find(([file]) => file.startsWith('cards/')) as [string, { id: string; version: number }]
    const newer = { ...card, version: card.version + 1 }
    const manifest = { ...snapshot.manifest, content: { ...snapshot.manifest.content, cards: [...snapshot.manifest.content.cards, `${card.id}-v${newer.version}.json`] } }
    const result = draftFromPack({ ...snapshot, manifest, entities: { ...snapshot.entities, [cardPath.replace(/-v\d+\.json$/, `-v${newer.version}.json`)]: newer as never } })
    expect(result.ok ? [] : result.problems).toEqual([expect.stringMatching(new RegExp(`two versions of "${card.id}"`))])
  })
})

describe('the zip export', () => {
  it('is the packs repository layout under the pack id, with a README, and imports back', async () => {
    const result = draftFromPack(await ledger())
    if (!result.ok) throw new Error(result.problems.join('\n'))
    const made = createOwnCard(result.draft, 'Reconcile Nightly')
    const draft = putContent(made.draft, 'cards', { ...made.draft.content.cards[made.id], description: 'Match the books every night.', score_changes: [{ score_id: 'budget', delta: -1 }] })
    const exported = await exportDraftArchive(draft, firstParty())
    if (!exported.ok) throw new Error(JSON.stringify(exported.issues))
    expect(exported.file_name).toBe('gilded_ledger-v1.0.0.zip')
    const names = Object.keys(exported.files)
    expect(names.slice(0, 2)).toEqual(['gilded_ledger/README.md', 'gilded_ledger/manifest.json'])
    expect(names.every((name) => name.startsWith('gilded_ledger/'))).toBe(true)
    expect(names).toContain('gilded_ledger/scenarios/ledger_payments_monolith-v1.json')

    const readme = exported.files['gilded_ledger/README.md']
    expect(readme).toContain(`# ${draft.name}`)
    expect(readme).toContain('Made for:** DDDnD\'s base game 1.0.0 (it works in any 1.x version from 1.0.0 on)')
    expect(readme).toContain('Reconcile Nightly')
    expect(readme).toContain('gilded_ledger-v1.0.0.dddnd-pack.json')
    // The tag to release it under and the game's import link (M4.32), not a placeholder for either
    expect(readme).toContain('make a release tagged `gilded_ledger-v1.0.0`')
    expect(readme).toContain('https://raw.githubusercontent.com/<you>/<repository>/gilded_ledger-v1.0.0/<path to this folder>/manifest.json')
    expect(readme).toContain('`https://dddnd.app/community?pack=`')
    expect(readme).toContain('Pin the link to a tag')

    const back = draftFromPack(await readPackArchive(archiveOf(exported.files), exported.file_name))
    if (!back.ok) throw new Error(back.problems.join('\n'))
    expect(back.draft.content).toEqual(draft.content)
  })

  it('carries the license text it is given, and the README says where it is (M4.8a)', async () => {
    const result = draftFromPack(await ledger())
    if (!result.ok) throw new Error(result.problems.join('\n'))
    // The Studio's own license, as on a pack started in the Studio
    const { license: _imported, ...draft } = result.draft
    const exported = await exportDraftArchive(draft, firstParty(), { [DRAFT_LICENSE]: 'THE GPL TEXT' })
    if (!exported.ok) throw new Error(JSON.stringify(exported.issues))
    expect(exported.files['gilded_ledger/LICENSE']).toBe('THE GPL TEXT')
    expect(exported.files['gilded_ledger/README.md']).toContain("**License:** GPL-3.0-or-later, like DDDnD's base game. The full text is in `LICENSE`.")

    // The license file isn't part of the pack: the zip still imports as the same draft
    const back = draftFromPack(await readPackArchive(archiveOf(exported.files), exported.file_name))
    if (!back.ok) throw new Error(back.problems.join('\n'))
    expect(back.draft.content).toEqual(draft.content)
  })

  it("names a pack's own license, and says when the zip has no text for it", async () => {
    const result = draftFromPack(await ledger())
    if (!result.ok) throw new Error(result.problems.join('\n'))
    // The Gilded Ledger was released GPL-3.0-only, and an import keeps it (D26)
    const draft = result.draft
    expect(draftLicense(draft)).toEqual({ id: 'GPL-3.0-only', same_as_game: false })
    expect(draftLicense({})).toEqual({ id: DRAFT_LICENSE, same_as_game: true })

    const withText = await exportDraftArchive(draft, firstParty(), { 'GPL-3.0-only': 'THE GPL TEXT' })
    if (!withText.ok) throw new Error(JSON.stringify(withText.issues))
    expect(withText.files['gilded_ledger/LICENSE']).toBe('THE GPL TEXT')
    expect(withText.files['gilded_ledger/README.md']).toContain('**License:** GPL-3.0-only. The full text is in `LICENSE`.')

    const withoutText = await exportDraftArchive(draft, firstParty())
    if (!withoutText.ok) throw new Error(JSON.stringify(withoutText.issues))
    expect(withoutText.files['gilded_ledger/LICENSE']).toBeUndefined()
    expect(withoutText.files['gilded_ledger/README.md']).toContain("**License:** GPL-3.0-only. This zip doesn't include the license's text: add it as `LICENSE` before you publish.")
  })
})

describe('the pack "Play it" sends (D15)', () => {
  it('plays before the author has added their name, without changing the draft', async () => {
    const result = draftFromPack(await ledger())
    if (!result.ok) throw new Error(result.problems.join('\n'))
    const draft = { ...result.draft, authors: [] }
    expect((await exportDraftBundle(draft, firstParty())).ok).toBe(false)

    const preview = await previewBundle(draft, firstParty())
    if (!preview.ok) throw new Error(JSON.stringify(preview.issues))
    expect((await readPackBundle(preview.text, 'preview.dddnd-pack.json')).manifest.authors).toEqual([{ name: PREVIEW_AUTHOR }])
    expect(draft.authors).toEqual([])
  })

  it('still refuses what the game would refuse, with the same issues', async () => {
    const result = draftFromPack(await ledger())
    if (!result.ok) throw new Error(result.problems.join('\n'))
    const card = Object.values(result.draft.content.cards)[0]
    const broken = putContent(result.draft, 'cards', { ...card, name: '' })
    const preview = await previewBundle(broken, firstParty())
    expect(preview.ok).toBe(false)
    expect(preview.ok ? [] : preview.issues.map((issue) => issue.message)).toContainEqual(expect.stringMatching(/name/))
  })
})
