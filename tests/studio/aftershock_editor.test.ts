/**
 * The aftershock editor's add row (M4.6, M4.33, M4.34): "+ New aftershock",
 * the game's aftershocks (the newest version of each, once), and "Learn how"
 * while there's room; "That's the most the game allows" only when the item
 * is full, with or without a tutorial to offer.
 */

import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { computed } from 'vue'

import { AFTERSHOCKS_PER_ITEM, createOwnCard, draftForNewTopic, manifestRefs } from '@/domains/authoring'
import type { ContentPackManifest } from '@/domains/content/model'
import { ContentPackRegistry } from '@/domains/content/services/content_pack_registry'
import { firstPartyPackKey } from '@/domains/content/services/pack_identity'
import { createFileContentProvider } from '../../scripts/lib/file_content_provider'

const BASE = path.resolve('content')
const MANIFEST = JSON.parse(readFileSync(path.join(BASE, 'manifest.json'), 'utf8')) as ContentPackManifest

vi.mock('@studio/content/first_party', () => ({
  loadFirstParty: async () => {
    const provider = createFileContentProvider(BASE)
    const registry = new ContentPackRegistry()
    registry.registerPack(MANIFEST, provider)
    return { packs: [{ manifest: MANIFEST, provider }], base: registry.createScopedProvider(firstPartyPackKey('base')) }
  },
  listBaseRefs: async (section: 'delayed_effects') => manifestRefs(MANIFEST, section),
}))
vi.mock('@studio/state/studio_state', () => ({ ownWord: () => 'yours' }))

const { default: AftershockEditor } = await import('@studio/workspace/aftershock_editor.vue')
const { LEARN_SKILL } = await import('@studio/workspace/skill_tutorial')

const card = createOwnCard(draftForNewTopic({ name: 'On Call', authors: [] }, []).draft, 'Add a Second On-Call')
const props = (count: number) => ({
  draft: card.draft,
  section: 'cards' as const,
  itemId: card.id,
  aftershocks: Array.from({ length: count }, (_, index) => ({ ref: { id: `shock_${index}`, version: 1 }, own: false, entity: null })),
  scoreOptions: [],
  stakeholderOptions: [],
  gameMembers: [],
  seatsLeft: 4,
})
const LIMIT = "That's the most the game allows on one card."
const withLearn = { global: { provide: { [LEARN_SKILL as symbol]: computed(() => () => {}) } } }

describe('the aftershock editor\'s add row', () => {
  it('with room and no tutorial (the guided round, an example), offers to add and never says it\'s full', () => {
    const wrapper = mount(AftershockEditor, { props: props(0) })
    expect(wrapper.find('[data-action="add-aftershock"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain(LIMIT)
    expect(wrapper.find('.learn').exists()).toBe(false)
  })

  it('with room and a tutorial, offers "Learn how" beside the add button', () => {
    const wrapper = mount(AftershockEditor, { props: props(0), ...withLearn })
    expect(wrapper.find('.add-row .learn').text()).toBe('Learn how, step by step')
    expect(wrapper.text()).not.toContain(LIMIT)
  })

  it('when full, says so, with or without a tutorial', () => {
    for (const options of [{}, withLearn]) {
      const wrapper = mount(AftershockEditor, { props: props(AFTERSHOCKS_PER_ITEM), ...options })
      expect(wrapper.find('[data-action="add-aftershock"]').exists()).toBe(false)
      expect(wrapper.text()).toContain(LIMIT)
    }
  })

  it('lists each of the game\'s aftershocks once, by its newest version', async () => {
    const wrapper = mount(AftershockEditor, { props: props(0) })
    await vi.waitFor(async () => {
      await flushPromises()
      expect(wrapper.findAll('.add-game option').length).toBeGreaterThan(1)
    })
    const names = wrapper.findAll('.add-game option').slice(1).map((option) => option.text())
    expect(names.filter((name) => name === 'Improved Domain Clarity')).toHaveLength(1)
    expect(new Set(names).size).toBe(names.length)
    expect(wrapper.findAll('.add-game option').find((option) => option.text() === 'Improved Domain Clarity')!.attributes('value')).toBe('improved_clarity-v2')
  })
})
