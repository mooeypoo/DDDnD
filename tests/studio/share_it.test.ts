/**
 * "Share it" (M4.31, D42): the export page says how players get the pack,
 * a file or a GitHub link, and checks the link by the game's own rule; the
 * summary points there once the pack is exported.
 */

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import { createDraft, releaseDraft } from '@/domains/authoring'

vi.mock('@studio/state/studio_state', () => ({ studio: { ready: true, persistent: true, drafts: [] }, importPack: vi.fn(), removeDraft: vi.fn() }))

const { default: ShareSection } = await import('@studio/workspace/share_section.vue')
const { default: SummaryView } = await import('@studio/workspace/summary_view.vue')

const draft = { ...createDraft({ kind: 'retelling', name: 'Payments at Acme', prefix: 'payments' }), authors: [{ name: 'Ana' }] }

describe('Share it', () => {
  it('gives both ways with this version\'s file, folder and tag, and no ember of its own', () => {
    const wrapper = mount(ShareSection, { props: { draft, version: '1.2.0' } })
    expect(wrapper.findAll('.way-title').map((title) => title.text())).toEqual(['Send the file', 'Put it on GitHub'])
    const codes = wrapper.findAll('code').map((code) => code.text())
    expect(codes).toContain('payments-v1.2.0.dddnd-pack.json')
    expect(codes).toContain('payments')
    expect(codes).toContain('https://raw.githubusercontent.com/<you>/<repository>/payments-v1.2.0/payments/manifest.json')
    // The export page's ember is its download
    expect(wrapper.findAll('.button-primary')).toEqual([])
    expect(wrapper.find('.why').text()).toContain('Why only GitHub?')
  })

  it('checks a link as the game would, and turns a github.com page into the raw link', async () => {
    const wrapper = mount(ShareSection, { props: { draft, version: '1.2.0' } })
    const input = wrapper.find('input')
    const result = () => wrapper.find('#share-link-result').text()

    await input.setValue('https://github.com/ana/packs/blob/payments-v1.2.0/payments/manifest.json')
    expect(result()).toContain('Give players its raw link instead: https://raw.githubusercontent.com/ana/packs/payments-v1.2.0/payments/manifest.json')
    expect(result()).toContain('pinned to the tag “payments-v1.2.0”')
    expect(result()).toContain('comes from ana on GitHub')

    await input.setValue('https://raw.githubusercontent.com/ana/packs/main/payments/manifest.json')
    expect(result()).toContain('It points to the branch “main”')
    expect(wrapper.find('.result-warning').exists()).toBe(true)

    await input.setValue('https://drive.example.com/payments/manifest.json')
    expect(result()).toBe('The game won\'t load this. Packs can only be loaded from GitHub (raw.githubusercontent.com or a github.io site) for now.')
  })
})

describe('the summary, once exported', () => {
  it('offers "How to share it" on the done export step, which opens the export page at Share it', () => {
    const notYet = mount(SummaryView, { props: { draft, seats: 8, checkState: 'done', issues: [], notes: 0 } })
    expect(notYet.text()).not.toContain('How to share it')

    const exported = mount(SummaryView, { props: { draft: releaseDraft(draft, '1.0.0'), seats: 8, checkState: 'done', issues: [], notes: 0 } })
    const button = exported.findAll('button').find((candidate) => candidate.text() === 'How to share it')!
    button.trigger('click')
    expect(exported.emitted('select')).toEqual([[{ kind: 'release', part: 'share' }]])
  })
})

describe('the game link (M4.32)', () => {
  it('shows once a link checks out, and points at the game the Studio links to', async () => {
    const { LINKS } = await import('@studio/content/links')
    const { GAME_URL } = await import('@/domains/authoring')
    expect(LINKS.game).toBe(GAME_URL)
    const wrapper = mount(ShareSection, { props: { draft, version: '1.2.0' } })
    expect(wrapper.text()).not.toContain('Or send players this game link')
    await wrapper.find('input').setValue('https://raw.githubusercontent.com/ana/packs/payments-v1.2.0/payments/manifest.json')
    expect(wrapper.find('#share-link-result').text()).toContain('Or send players this game link.')
    expect(wrapper.findAll('#share-link-result code').map((code) => code.text())).toContain('https://dddnd.app/community?pack=https%3A%2F%2Fraw.githubusercontent.com%2Fana%2Fpacks%2Fpayments-v1.2.0%2Fpayments%2Fmanifest.json')
    expect(wrapper.find('a[href$="/guide/facilitating"]').exists()).toBe(true)
  })
})
