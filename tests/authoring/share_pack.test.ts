/**
 * Sharing a pack (M4.31, D42): the file and tag a version goes out under,
 * and checking the link an author will give players against the game's own
 * source rule (ADR 0003), including the GitHub page links authors copy.
 */

import { describe, expect, it } from 'vitest'

import { checkShareLink, createDraft, GAME_IMPORT_PATH, GAME_URL, gameImportLink, rawLinkFromGitHubPage, shareGuide } from '@/domains/authoring'
import { BAZAAR_PATH } from '@/ui/community/community_routes'
import { checkPackSourceUrl } from '@/domains/content/services/pack_source_policy'

const RAW = 'https://raw.githubusercontent.com/ana/workshop-packs/payments-v1.0.0/payments/manifest.json'

describe('what sharing a version takes', () => {
  it('names the file, the zip\'s folder, a pinned tag, and the link players will use', () => {
    const draft = createDraft({ kind: 'retelling', name: 'Payments at Acme', prefix: 'payments' })
    const guide = shareGuide(draft, '1.2.0')
    expect(guide).toEqual({
      file_name: 'payments-v1.2.0.dddnd-pack.json',
      folder: 'payments',
      tag: 'payments-v1.2.0',
      link_shape: 'https://raw.githubusercontent.com/<you>/<repository>/payments-v1.2.0/payments/manifest.json',
    })
  })

  it('suggests a tag the game reads as a release, so the link it makes is pinned', () => {
    const { tag, folder } = shareGuide(createDraft({ kind: 'new_topic', name: 'On call', prefix: 'oncall' }), '2.0.1')
    const check = checkPackSourceUrl(`https://raw.githubusercontent.com/ana/packs/${tag}/${folder}/manifest.json`)
    expect(check.ok && check.source.pinning).toBe('release_tag')
  })
})

describe('the raw link behind a GitHub page', () => {
  it('reads a file\'s page, its Raw button, and its folder\'s page', () => {
    expect(rawLinkFromGitHubPage('https://github.com/ana/workshop-packs/blob/payments-v1.0.0/payments/manifest.json')).toBe(RAW)
    expect(rawLinkFromGitHubPage('https://github.com/ana/workshop-packs/raw/payments-v1.0.0/payments/manifest.json')).toBe(RAW)
    expect(rawLinkFromGitHubPage('https://github.com/ana/workshop-packs/tree/payments-v1.0.0/payments')).toBe(RAW)
    expect(rawLinkFromGitHubPage(' https://github.com/ana/workshop-packs/tree/payments-v1.0.0/payments/ ')).toBe(RAW)
  })

  it('leaves alone what isn\'t a pack\'s page on github.com', () => {
    expect(rawLinkFromGitHubPage(RAW)).toBeNull()
    expect(rawLinkFromGitHubPage('https://github.com/ana/workshop-packs')).toBeNull()
    expect(rawLinkFromGitHubPage('https://github.com/ana/workshop-packs/blob/main/payments/cards/a.json')).toBeNull()
    expect(rawLinkFromGitHubPage('https://gitlab.com/ana/packs/blob/v1.0.0/manifest.json')).toBeNull()
    expect(rawLinkFromGitHubPage('not a link')).toBeNull()
  })
})

describe('checking the link players will get', () => {
  it('says nothing about an empty field', () => {
    expect(checkShareLink('  ')).toEqual({ state: 'empty' })
  })

  it('loads a raw link pinned to a release tag, as it is', () => {
    expect(checkShareLink(RAW)).toEqual({ state: 'loads', url: RAW, pinning: 'release_tag', owner: 'ana', ref: 'payments-v1.0.0', rewritten: false, game_link: gameImportLink(RAW) })
  })

  it('turns a GitHub page link into the raw link players need', () => {
    const check = checkShareLink('https://github.com/ana/workshop-packs/blob/payments-v1.0.0/payments/manifest.json')
    expect(check).toMatchObject({ state: 'loads', url: RAW, rewritten: true })
  })

  it('loads a branch or a github.io site, but says it can change under a saved game', () => {
    expect(checkShareLink('https://raw.githubusercontent.com/ana/workshop-packs/main/payments/manifest.json')).toMatchObject({ state: 'loads', pinning: 'unpinned', ref: 'main' })
    expect(checkShareLink('https://ana.github.io/packs/payments/manifest.json')).toMatchObject({ state: 'loads', pinning: 'unpinned', owner: 'ana' })
  })

  it('refuses what the game refuses, in the game\'s words', () => {
    const elsewhere = checkShareLink('https://example.com/packs/payments/manifest.json')
    expect(elsewhere).toEqual({ state: 'refused', reason: 'Packs can only be loaded from GitHub (raw.githubusercontent.com or a github.io site) for now.' })
    expect(checkShareLink('https://github.com/ana/workshop-packs')).toMatchObject({ state: 'refused' })
    expect(checkShareLink('http://raw.githubusercontent.com/ana/p/v1.0.0/manifest.json')).toMatchObject({ state: 'refused' })
  })
})

describe('the game link players can click', () => {
  it('opens the game\'s Import a pack with the link filled in, encoded whole', () => {
    expect(gameImportLink(RAW)).toBe('https://dddnd.app/community?pack=https%3A%2F%2Fraw.githubusercontent.com%2Fana%2Fworkshop-packs%2Fpayments-v1.0.0%2Fpayments%2Fmanifest.json')
    expect(new URL(gameImportLink(RAW)).searchParams.get('pack')).toBe(RAW)
  })

  it('is the game\'s own bazaar path and site, so a moved route breaks this test, not players\' links', () => {
    expect(GAME_IMPORT_PATH).toBe(BAZAAR_PATH)
    expect(GAME_URL).toBe('https://dddnd.app')
  })
})
