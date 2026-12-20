/**
 * The editors' actions and wording (the UI/UX audit, slice 2): every editor's
 * actions sit in its head; the game's content is shown locked, with one line
 * and a "Why?"; removing has a verb per scope ("Take out of this pack" for
 * the game's, "Delete" for your own) and asks first.
 */

import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

import { balanceHints, createOwnCard, putContent, draftBalance, gameBalance, draftFromBaseScenario, goToRoundStep, isOwn, manifestRefs, scenarioRefs, type DeckSection, type DraftPack } from '@/domains/authoring'
import type { ContentPackManifest } from '@/domains/content/model'
import { ContentPackRegistry } from '@/domains/content/services/content_pack_registry'
import { firstPartyPackKey } from '@/domains/content/services/pack_identity'
import { createFileContentProvider } from '../../scripts/lib/file_content_provider'

const BASE = path.resolve('content')

function baseRegistry() {
  const manifest = JSON.parse(readFileSync(path.join(BASE, 'manifest.json'), 'utf8')) as ContentPackManifest
  const provider = createFileContentProvider(BASE)
  const registry = new ContentPackRegistry()
  registry.registerPack(manifest, provider)
  return { manifest, provider, base: registry.createScopedProvider(firstPartyPackKey('base')) }
}

// The Studio's adapter reads the game's content over HTTP; here it reads the repository's
vi.mock('@studio/content/first_party', () => ({
  loadFirstParty: async () => {
    const { manifest, provider, base } = baseRegistry()
    return { packs: [{ manifest, provider }], base }
  },
  listBaseRefs: async (section: DeckSection) => manifestRefs(baseRegistry().manifest, section),
  loadGameBalance: async () => {
    const { manifest, base } = baseRegistry()
    return gameBalance(await Promise.all(manifest.scenarios.map((ref) => base.loadScenario(ref))), base)
  },
}))

const { default: DeckItemView } = await import('@studio/workspace/deck_item_view.vue')
const { default: MemberView } = await import('@studio/workspace/member_view.vue')
const { default: CouncilView } = await import('@studio/workspace/council_view.vue')
const { default: DeckAddView } = await import('@studio/workspace/deck_add_view.vue')
const { default: WorkspaceView } = await import('@studio/workspace/workspace_view.vue')
const { closeDraft, startFromBaseScenario, startNewTopic, studio, updateDraft } = await import('@studio/state/studio_state')

async function monolith(): Promise<{ draft: DraftPack; ownCardId: string }> {
  const { draft } = await draftFromBaseScenario(baseRegistry().base, { id: 'monolith_of_mild_despair', version: 2 }, { name: 'Ours', prefix: 'ours', authors: [] })
  const made = createOwnCard(draft, 'Pair On It')
  return { draft: made.draft, ownCardId: made.id }
}

/** The game's content loads from disk here: wait until the editor has its head. */
async function loaded(wrapper: ReturnType<typeof mount>) {
  await vi.waitFor(async () => {
    await flushPromises()
    expect(wrapper.find('.editor-head').exists()).toBe(true)
  })
}

const headButtons = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('.editor-head .head-actions button').map((button) => button.text())

async function mountItem(draft: DraftPack, itemRef: { id: string; version: number }) {
  const wrapper = mount(DeckItemView, { props: { section: 'cards', itemRef, draft, scoreOptions: [], stakeholderOptions: [], gameMembers: [], seatsLeft: 4 } })
  await loaded(wrapper)
  return wrapper
}

describe('a card from the game', () => {
  it('is shown locked: its actions in the head, one line on what to do, and the reasons behind "Why?"', async () => {
    const { draft } = await monolith()
    const gameCard = scenarioRefs(draft, 'card_refs').find((ref) => !isOwn(draft, 'cards', ref))!
    const wrapper = await mountItem(draft, gameCard)
    expect(headButtons(wrapper)).toEqual(['Make my own version', 'Take out of this pack'])
    expect(wrapper.find('.locked-note > p').text()).toBe('It plays exactly as in DDDnD. To change it, make your own version.')
    expect(wrapper.find('.locked-note details summary').text()).toBe('Why?')
    // Its limits, read-only, like everything else about it
    expect(wrapper.text()).toContain('How often it can be played')
    // No ember button in an editor: the toolbar's Export is the one (§9)
    expect(wrapper.find('.button-primary').exists()).toBe(false)
  })
})

describe('your own card', () => {
  it('is deleted from the head, after saying what goes', async () => {
    const { draft, ownCardId } = await monolith()
    const wrapper = await mountItem(draft, { id: ownCardId, version: 1 })
    expect(headButtons(wrapper)).toEqual(['Delete'])

    await wrapper.find('.head-actions .button-danger').trigger('click')
    expect(wrapper.find('.confirm-text').text()).toBe('Delete “Pair On It”? It\'s gone from your pack.')
    await wrapper.findAll('.confirm button').find((button) => button.text() === 'Keep it')!.trigger('click')
    expect(wrapper.find('.confirm').exists()).toBe(false)

    await wrapper.find('.head-actions .button-danger').trigger('click')
    await wrapper.findAll('.confirm button').find((button) => button.text() === 'Delete')!.trigger('click')
    const emitted = wrapper.emitted('change')!
    const [changed] = emitted[emitted.length - 1] as [DraftPack]
    expect(changed.content.cards[ownCardId]).toBeUndefined()
  })
})

describe('naming a new card', () => {
  it("settles its id where it is: the same card stays open, with no fresh opening to scroll the editor to the top mid-click", async () => {
    const { draft } = await monolith()
    const made = createOwnCard(draft, 'New card')
    const wrapper = await mountItem(made.draft, { id: made.id, version: 1 })
    const name = wrapper.find('input[data-field="name"]')
    await name.setValue('Pair On It Again')
    // The workspace hands the edited draft back, as it does after every keystroke
    const changes = wrapper.emitted('change')!
    const typed = changes[changes.length - 1][0] as DraftPack
    await wrapper.setProps({ draft: typed })
    await name.trigger('change')
    const [[settled, ref]] = wrapper.emitted('settle') as [[DraftPack, { id: string; version: number }]]
    expect(ref).toEqual({ id: 'ours_pair_on_it_again', version: 1 })
    expect(settled.content.cards[ref.id]?.name).toBe('Pair On It Again')
    expect(wrapper.emitted('select')).toBeUndefined()
  })
})

describe("your own card's balance", () => {
  it("says it changes nothing yet, and shows its deck beside the game's (D3)", async () => {
    const { draft, ownCardId } = await monolith()
    const { manifest, base } = baseRegistry()
    const game = await gameBalance(await Promise.all(manifest.scenarios.map((ref) => base.loadScenario(ref))), base)
    const decks = await draftBalance(draft, base)
    const wrapper = mount(DeckItemView, {
      props: { section: 'cards', itemRef: { id: ownCardId, version: 1 }, draft, scoreOptions: [], stakeholderOptions: [], gameMembers: [], seatsLeft: 4, balance: { decks, game, hints: balanceHints(draft, decks, game) } },
    })
    await loaded(wrapper)
    expect(wrapper.find('.nudge').text()).toBe("Pair On It changes nothing yet. Playing it is a wasted turn. Give it a change to a score or to someone's satisfaction.")
    expect(wrapper.findAll('.field-hint').map((hint) => hint.text())).toContainEqual(expect.stringMatching(/^Your cards net \+\d+\.\d on average, aftershocks included; the game's scenarios: \+9\.0 to \+12\.2\.$/))

    // While the pack is checked again, the numbers stay, dimmed, with a turning ring (M4.26)
    await wrapper.setProps({ updating: true })
    const line = wrapper.findAll('.field-hint').find((hint) => hint.text().startsWith('Your cards net'))!
    expect(line.classes()).toEqual(expect.arrayContaining(['working', 'is-updating']))
    expect(line.attributes('aria-busy')).toBe('true')
    expect(wrapper.find('.nudge').classes()).toContain('is-updating')
  })

  it('writes its net with a true minus, like every change (M4.34)', async () => {
    const { draft, ownCardId } = await monolith()
    const card = draft.content.cards[ownCardId]
    const costly = putContent(draft, 'cards', { ...card, score_changes: [{ score_id: 'team_morale', delta: -3 }] })
    const wrapper = mount(DeckItemView, { props: { section: 'cards', itemRef: { id: ownCardId, version: 1 }, draft: costly, scoreOptions: [], stakeholderOptions: [], gameMembers: [], seatsLeft: 4 } })
    await loaded(wrapper)
    expect(wrapper.find('.plain').text()).toContain('It nets \u22123.')
  })
})

describe('a council member from the game', () => {
  it('is copied or taken out of this pack from the head, and says what taking them out does', async () => {
    const { draft } = await monolith()
    const cto = scenarioRefs(draft, 'stakeholder_refs').find((ref) => ref.id === 'cto')!
    const options = scenarioRefs(draft, 'stakeholder_refs').map((ref) => ({ id: ref.id, name: ref.id }))
    const wrapper = mount(MemberView, { props: { memberRef: cto, draft, scoreOptions: [], stakeholderOptions: options, changes: [], gameMembers: [], seatsLeft: 4, deckChoices: [] } })
    await loaded(wrapper)
    expect(headButtons(wrapper)).toEqual(['Copy to a new member', 'Take out of this pack'])
    expect(wrapper.find('.locked-note > p').text()).toBe('They react exactly as in DDDnD. To change them, copy them to a new member.')

    await wrapper.findAll('.head-actions button').find((button) => button.text() === 'Take out of this pack')!.trigger('click')
    expect(wrapper.find('.confirm-text').text()).toMatch(/^Take “Chief Technology Officer” out of this pack\? They won't take part\./)
    expect(wrapper.findAll('.confirm button').map((button) => button.text())).toEqual(['Keep them', 'Take them out'])
  })
})

describe('the last council member', () => {
  it('can\'t be taken out: the button is off, and the hint says why', async () => {
    const { draft } = await monolith()
    const cto = scenarioRefs(draft, 'stakeholder_refs').find((ref) => ref.id === 'cto')!
    const wrapper = mount(MemberView, { props: { memberRef: cto, draft, scoreOptions: [], stakeholderOptions: [{ id: 'cto', name: 'Chief Technology Officer' }], changes: [], gameMembers: [], seatsLeft: 7, deckChoices: [] } })
    await loaded(wrapper)
    const takeOut = wrapper.findAll('.head-actions button').find((button) => button.text() === 'Take out of this pack')!
    expect(takeOut.attributes('disabled')).toBeDefined()
    expect(wrapper.find('.editor-head .field-hint').text()).toBe('A council needs at least one member: seat someone else before taking Chief Technology Officer out.')
  })
})

describe('the council page', () => {
  it('marks only your own members, and makes new ones with a quiet "+ New member"', async () => {
    const { draft } = await monolith()
    const wrapper = mount(CouncilView, { props: { draft, councilRefs: scenarioRefs(draft, 'stakeholder_refs'), names: {} } })
    await flushPromises()
    expect(wrapper.findAll('.member-mark')).toHaveLength(0)
    const create = wrapper.find('.seat-own')
    expect(create.text()).toBe('+ New member')
    expect(create.classes()).toContain('button-quiet')
  })
})

describe.each(['cards', 'events'] as const)('adding game %s to the deck', (section) => {
  it('keeps focus in the list, then returns it to the filter when no results remain', async () => {
    const { draft } = await monolith()
    const wrapper = mount(DeckAddView, {
      attachTo: document.body,
      props: {
        section,
        draft,
        onChange: (changed: DraftPack) => { void wrapper.setProps({ draft: changed }) },
      },
    })
    await vi.waitFor(async () => {
      await flushPromises()
      expect(wrapper.findAll('.choice-row button').length).toBeGreaterThan(2)
    })

    const buttons = wrapper.findAll('.choice-row button')
    const nextLabel = buttons[1].attributes('aria-label')
    ;(buttons[0].element as HTMLButtonElement).focus()
    await buttons[0].trigger('click')
    await flushPromises()
    expect(document.activeElement?.getAttribute('aria-label')).toBe(nextLabel)

    const updatedButtons = wrapper.findAll('.choice-row button')
    const previousLabel = updatedButtons[updatedButtons.length - 2].attributes('aria-label')
    const lastButton = updatedButtons[updatedButtons.length - 1]
    ;(lastButton.element as HTMLButtonElement).focus()
    await lastButton.trigger('click')
    await flushPromises()
    expect(document.activeElement?.getAttribute('aria-label')).toBe(previousLabel)

    const remaining = wrapper.findAll('.choice-row button')[0]
    const name = remaining.attributes('aria-label')!.replace(/^Add /, '').replace(/ to the deck$/, '')
    const filter = wrapper.find('input[type="search"]')
    await filter.setValue(name)
    const onlyButton = wrapper.find('.choice-row button')
    ;(onlyButton.element as HTMLButtonElement).focus()
    await onlyButton.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Nothing matches that name.')
    expect(document.activeElement).toBe(filter.element)
    wrapper.unmount()
  })

  it('does not steal focus if it moves before the list updates', async () => {
    const { draft } = await monolith()
    const wrapper = mount(DeckAddView, {
      attachTo: document.body,
      props: {
        section,
        draft,
        onChange: (changed: DraftPack) => {
          void wrapper.setProps({ draft: changed })
          wrapper.get<HTMLInputElement>('input[type="search"]').element.focus()
        },
      },
    })
    await vi.waitFor(async () => {
      await flushPromises()
      expect(wrapper.find('.choice-row button').exists()).toBe(true)
    })
    const button = wrapper.get<HTMLButtonElement>('.choice-row button')
    button.element.focus()
    await button.trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('input[type="search"]').element)
    wrapper.unmount()
  })
})

describe.each(['retelling', 'new_topic'] as const)('guided %s focus', (kind) => {
  async function openStep(step: 'check' | 'play') {
    if (kind === 'retelling') {
      await startFromBaseScenario({ ref: { id: 'monolith_of_mild_despair', version: 2 }, name: 'Monolith' }, { guided: true })
    } else {
      await startNewTopic('A different topic', '', { guided: true })
    }
    updateDraft(goToRoundStep(studio.current!.draft, step))
    const wrapper = mount(WorkspaceView, { attachTo: document.body, props: { guided: true } })
    await flushPromises()
    return wrapper
  }

  it('keeps focus on the guide action when moving from checks to the last step', async () => {
    const wrapper = await openStep('check')
    const next = wrapper.get<HTMLButtonElement>('.guide-nav .button-primary')
    expect(next.text()).toBe('Next: play it')
    next.element.focus()
    await next.trigger('click')
    await flushPromises()
    const finish = wrapper.get<HTMLButtonElement>('.guide-nav .button-primary')
    expect(finish.text()).toBe('Finish the round')
    expect(document.activeElement).toBe(finish.element)
    await finish.trigger('click')
    expect(wrapper.emitted('leaveRound')).toBeTruthy()
    wrapper.unmount()
    await closeDraft()
  })

  it('moves focus into export when the guided export button disappears', async () => {
    const wrapper = await openStep('play')
    const exportButton = wrapper.get<HTMLButtonElement>('.editor-area .link-button')
    expect(exportButton.text()).toBe('Open the export page')
    exportButton.element.focus()
    await exportButton.trigger('click')
    await flushPromises()
    const heading = wrapper.get('#release-title')
    expect(heading.text()).toBe('Export your pack')
    expect(document.activeElement).toBe(heading.element)
    wrapper.unmount()
    await closeDraft()
  })

  it('does not move focus into export if focus has already moved elsewhere', async () => {
    const wrapper = await openStep('play')
    const exportButton = wrapper.get<HTMLButtonElement>('.editor-area .link-button')
    const finish = wrapper.get<HTMLButtonElement>('.guide-nav .button-primary')
    exportButton.element.focus()
    exportButton.element.addEventListener('click', () => finish.element.focus(), { once: true })
    await exportButton.trigger('click')
    await flushPromises()
    expect(wrapper.get('#release-title').text()).toBe('Export your pack')
    expect(document.activeElement).toBe(finish.element)
    wrapper.unmount()
    await closeDraft()
  })
})
