import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createEmptyBundle, type Scenario } from '@/domains/content/model'
import EndOfRunView from '@/ui/views/end_of_run_view.vue'

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))

const bundle = createEmptyBundle({ id: 'garden', version: 1, name: 'Community Garden' } as Scenario)
bundle.outcome_archetypes.set('soil_steward-v1', {
  id: 'soil_steward',
  version: 1,
  name: 'Soil Steward',
  description: 'You helped the soil thrive.',
})

vi.mock('@/ui/stores/game_store', () => ({
  useGameStore: () => ({
    hasActiveRun: true,
    isRunComplete: true,
    isPreview: true,
    isAboutModalOpen: false,
    isRulesModalOpen: false,
    scenarioBundle: bundle,
    gameState: null,
    runOutcome: {
      tier: 'success',
      archetype: 'soil_steward',
      turns_completed: 10,
      max_turns: 10,
      score_average: 74,
      completion_reason: 'max_turns_reached',
    },
  }),
}))

describe('end-of-run presentation', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('presents the pack-authored ending separately from the result tier', () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const wrapper = mount(EndOfRunView, {
      global: {
        plugins: [createPinia()],
        stubs: ['AboutModal', 'RulesModal', 'ShareResultCard', 'ClassPortrait'],
      },
    })

    expect(wrapper.find('.tier-label').text()).toBe('Success')
    expect(wrapper.find('.archetype-label').text()).toBe('Your Ending')
    expect(wrapper.find('.archetype-name').text()).toBe('Soil Steward')
    expect(wrapper.find('.archetype-description').text()).toBe('You helped the soil thrive.')
    wrapper.unmount()
  })
})
