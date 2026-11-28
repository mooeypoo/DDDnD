/**
 * Sharing a pack (M4.31, D42): the two ways players get it, and checking the
 * link an author means to give them.
 *
 * - **The file.** The `.dddnd-pack.json` a player imports in the bazaar. It
 *   goes by email, chat or a workshop's shared drive; nothing is hosted.
 * - **A link to GitHub.** The game loads packs only from GitHub for now (ADR
 *   0003): `raw.githubusercontent.com`, or a `github.io` site. The link points
 *   to the pack's `manifest.json`, best pinned to a release tag.
 *
 * Whether a link is one the game accepts is the content domain's rule
 * (`checkPackSourceUrl`), the same one the game and the CLI apply (ADR 0003,
 * decision 8). This module only turns the links authors actually copy from
 * GitHub's pages (a file's page, a folder's page) into the raw link that rule
 * reads, and says what the result means for the pack's players.
 */

import { checkPackSourceUrl, type PackPinning } from '../content/services/pack_source_policy'
import type { DraftPack } from './draft_pack'
import { draftFileName, draftPackId } from './draft_export'

/** The game, where players import a pack (the README and Share it point there). */
export const GAME_URL = 'https://dddnd.app'
/** The game's bazaar, which opens "Import a pack" from `?pack=` (the game's BAZAAR_PATH; a test keeps them one). */
export const GAME_IMPORT_PATH = '/community'

/**
 * A link that opens the game's "Import a pack" with the manifest's link
 * filled in (M4.32). It never imports by itself: the player still reads who
 * published the pack and confirms.
 */
export function gameImportLink(manifestUrl: string): string {
  return `${GAME_URL}${GAME_IMPORT_PATH}?pack=${encodeURIComponent(manifestUrl)}`
}

/** What sharing this version takes: its file, its zip's folder, and the tag to release it under. */
export interface ShareGuide {
  /** The file players import. */
  file_name: string
  /** The folder the zip holds (the pack id), which goes in the repository as it is. */
  folder: string
  /** A release tag for this version, in the DDDnD-packs style; the game reads it as pinned. */
  tag: string
  /** The link players will use, with the author's account and repository left to fill in. */
  link_shape: string
}

export function shareGuide(draft: DraftPack, version: string = draft.version): ShareGuide {
  const folder = draftPackId(draft)
  const tag = `${folder}-v${version}`
  return {
    file_name: draftFileName({ ...draft, version }),
    folder,
    tag,
    link_shape: `https://raw.githubusercontent.com/<you>/<repository>/${tag}/${folder}/manifest.json`,
  }
}

/** A link, checked: whether players can load the pack with it, and whether it can change under them. */
export type ShareLinkCheck =
  | { state: 'empty' }
  /** The game refuses it; `reason` is the game's own words. */
  | { state: 'refused'; reason: string }
  /**
   * The game loads it. `pinning` says whether what it points to can change:
   * a tag or commit can't (by convention, for a tag), a branch or a github.io
   * site can. `rewritten` is set when the link given was a GitHub page, and
   * `url` is the raw link to give players instead.
   */
  | { state: 'loads'; url: string; pinning: PackPinning; owner: string; ref?: string; rewritten: boolean; game_link: string }

const PAGE_HOSTS = new Set(['github.com', 'www.github.com'])

/**
 * The raw link behind a GitHub page link, or null when it isn't one:
 * - a file's page, `github.com/<owner>/<repo>/blob/<ref>/<path>/manifest.json`;
 * - its "Raw" button, `github.com/<owner>/<repo>/raw/<ref>/<path>/manifest.json`;
 * - a folder's page, `github.com/<owner>/<repo>/tree/<ref>/<path>` (the manifest is in it).
 * A ref whose name holds a "/" can't be told from the path here; it reads as
 * its first segment, as it does on the raw host (`checkPackSourceUrl`).
 */
export function rawLinkFromGitHubPage(input: string): string | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || !PAGE_HOSTS.has(url.hostname.toLowerCase())) return null
  const [owner, repo, view, ref, ...path] = url.pathname.split('/').filter(Boolean)
  if (!owner || !repo || !ref || !['blob', 'raw', 'tree'].includes(view)) return null
  const file = view === 'tree' ? [...path, 'manifest.json'] : path
  if (file[file.length - 1] !== 'manifest.json') return null
  return `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${file.join('/')}`
}

export function checkShareLink(input: string): ShareLinkCheck {
  const given = input.trim()
  if (!given) return { state: 'empty' }
  const raw = rawLinkFromGitHubPage(given)
  const check = checkPackSourceUrl(raw ?? given)
  if (!check.ok) return { state: 'refused', reason: check.reason }
  const { source } = check
  return { state: 'loads', url: source.manifest_url, pinning: source.pinning, owner: source.owner, ref: source.ref, rewritten: raw !== null, game_link: gameImportLink(source.manifest_url) }
}
