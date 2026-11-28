/**
 * Skill tutorials in the Studio (M4.33, D44): the panel shows the current
 * step with its tip and button, "Keep building" or the next tutorial once
 * done; the summary lists the pack's tutorials; none is offered without a
 * workspace to run it (an example, the guided round).
 */

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed } from 'vue'

import { addReaction, beginTutorial, createOwnMember, createOwnScore, draftForNewTopic, putContent, tutorialProgress, type DraftPack } from '@/domains/authoring'

vi.mock('@studio/state/studio_state', () => ({ studio: { ready: true, persistent: true, drafts: [] }, importPack: vi.fn(), removeDraft: vi.fn(), ownWord: () => 'yours' }))

const { default: TutorialPanel } = await import('@studio/workspace/tutorial_panel.vue')
const { default: SummaryView } = await import('@studio/workspace/summary_view.vue')
const { LEARN_SKILL } = await import('@studio/workspace/skill_tutorial')

function topic(): DraftPack {
  let draft = draftForNewTopic({ name: 'On Call', authors: [{ name: 'Ada' }] }, []).draft
  draft = createOwnScore(draft, 'Uptime')!.draft
  return createOwnScore(draft, 'Rest')!.draft
}

describe('the tutorial panel', () => {
  it('shows the first step not done, with its tip and the Studio\'s own button', async () => {
    const draft = topic()
    const wrapper = mount(TutorialPanel, { props: { progress: tutorialProgress(draft, beginTutorial(draft, 'reaction')), next: 'aftershock' } })
    expect(wrapper.find('h2').text()).toBe('Make a reaction')
    expect(wrapper.find('.tutorial-count').text()).toBe('1 of 6')
    const current = wrapper.find('[aria-current="step"]')
    expect(current.text()).toContain('Have a person of your own at the table.')
    expect(current.text()).toContain('Reactions belong to your own council members.')
    await current.find('button').trigger('click')
    expect(wrapper.emitted('go')).toEqual([[{ kind: 'create', what: 'member' }]])
    // Never an ember: the editor below keeps its own
    expect(wrapper.findAll('.button-primary')).toEqual([])
  })

  it('moves on as the draft does, and says "Show me" for what the author does themselves', () => {
    const member = createOwnMember(topic(), 'Head of Support')
    const tutorial = beginTutorial(member.draft, 'reaction')
    const scores = Object.values(member.draft.content.scores)
    const draft = addReaction(member.draft, member.id, { id: scores[0].id, name: scores[0].name }).draft
    const wrapper = mount(TutorialPanel, { props: { progress: tutorialProgress(draft, tutorial), next: 'aftershock' } })
    expect(wrapper.find('.tutorial-count').text()).toBe('3 of 6')
    expect(wrapper.find('[aria-current="step"]').text()).toContain('Say when they speak up.')
    expect(wrapper.find('[aria-current="step"] button').text()).toBe('Show me')
    expect(wrapper.findAll('.is-done').length).toBe(3)
  })

  it('once done, names what was made and offers "Keep building" or the next tutorial', async () => {
    const member = createOwnMember(topic(), 'Head of Support')
    const tutorial = beginTutorial(member.draft, 'reaction')
    const scores = Object.values(member.draft.content.scores)
    const added = addReaction(member.draft, member.id, { id: scores[1].id, name: scores[1].name })
    const rule = added.draft.content.stakeholder_reaction_rules[added.id]
    const draft = putContent(added.draft, 'stakeholder_reaction_rules', {
      ...rule,
      name: 'Pager Fatigue',
      condition: { ...rule.condition, value: 30 },
      stakeholder_changes: [{ stakeholder_id: member.id, delta: -5 }],
    })
    const wrapper = mount(TutorialPanel, { props: { progress: tutorialProgress(draft, tutorial), next: 'aftershock' } })
    expect(wrapper.find('[role="status"]').text()).toContain('You made a reaction: Pager Fatigue.')
    const buttons = wrapper.findAll('.done-actions button')
    expect(buttons.map((button) => button.text())).toEqual(['Keep building', 'Next: Add an aftershock'])
    await buttons[1].trigger('click')
    expect(wrapper.emitted('start')).toEqual([['aftershock']])
  })
})

describe('the summary\'s "Learn a skill"', () => {
  const props = { draft: topic(), seats: 8, checkState: 'done' as const, issues: [], notes: 0 }

  it('lists the pack\'s tutorials and starts one', async () => {
    const learn = vi.fn()
    const wrapper = mount(SummaryView, { props, global: { provide: { [LEARN_SKILL as symbol]: computed(() => learn) } } })
    const section = wrapper.find('[aria-labelledby="summary-learn"]')
    expect(section.findAll('.skill strong').map((title) => title.text())).toEqual(['Make a reaction.', 'Add an aftershock.', 'Couple two scores.'])
    await section.findAll('button')[2].trigger('click')
    expect(learn).toHaveBeenCalledWith('coupling')
  })

  it('isn\'t there without a workspace to run one (an example, the guided round)', () => {
    expect(mount(SummaryView, { props }).find('[aria-labelledby="summary-learn"]').exists()).toBe(false)
    const off = mount(SummaryView, { props, global: { provide: { [LEARN_SKILL as symbol]: computed(() => null) } } })
    expect(off.find('[aria-labelledby="summary-learn"]').exists()).toBe(false)
  })
})
