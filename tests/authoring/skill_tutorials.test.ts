/**
 * Skill tutorials (M4.33, D44): each step ticks from what the author made,
 * never from the Studio's own defaults, and only for what's new since the
 * tutorial began.
 */

import { describe, expect, it } from 'vitest'

import {
  addNewAftershock,
  addReaction,
  beginTutorial,
  createDraft,
  createOwnCard,
  createOwnCoupling,
  createOwnMember,
  createOwnScore,
  draftForNewTopic,
  nextSkill,
  putContent,
  setReactionCondition,
  skillsFor,
  tutorialProgress,
  type DraftPack,
} from '@/domains/authoring'

function topic(): DraftPack {
  let draft = draftForNewTopic({ name: 'On Call', authors: [{ name: 'Ada' }] }, []).draft
  draft = createOwnScore(draft, 'Uptime')!.draft
  return createOwnScore(draft, 'Rest')!.draft
}
const ticks = (draft: DraftPack, tutorial: ReturnType<typeof beginTutorial>) =>
  Object.fromEntries(tutorialProgress(draft, tutorial).steps.map((step) => [step.step, step.done]))

describe('which tutorials a pack has', () => {
  it('offers coupling only to a new subject, which has scores of its own', () => {
    expect(skillsFor(createDraft({ kind: 'retelling', name: 'Acme', prefix: 'acme' }))).toEqual(['reaction', 'aftershock'])
    expect(skillsFor(topic())).toEqual(['reaction', 'aftershock', 'coupling'])
    expect(nextSkill(topic(), 'reaction')).toBe('aftershock')
    expect(nextSkill(topic(), 'coupling')).toBeNull()
    expect(nextSkill(createDraft({ kind: 'retelling', name: 'Acme', prefix: 'acme' }), 'aftershock')).toBeNull()
  })
})

describe('Make a reaction', () => {
  it('starts by asking for a person of your own, and points at "+ New member"', () => {
    const draft = topic()
    const progress = tutorialProgress(draft, beginTutorial(draft, 'reaction'))
    expect(progress.steps.map((step) => step.step)).toEqual(['a_score', 'own_member', 'add', 'when', 'feel', 'name'])
    expect(progress.steps[0]).toEqual({ step: 'a_score', done: true, target: null })
    expect(progress.steps[1]).toEqual({ step: 'own_member', done: false, target: { kind: 'create', what: 'member' } })
    expect(progress.steps[2].target).toBeNull()
    expect(progress.made).toBeNull()
  })

  it('asks a new subject without scores for one first, since a reaction watches a score; a retelling has the game\'s', () => {
    const bare = draftForNewTopic({ name: 'Blank', authors: [] }, []).draft
    expect(tutorialProgress(bare, beginTutorial(bare, 'reaction')).steps[0]).toEqual({ step: 'a_score', done: false, target: { kind: 'create', what: 'score' } })
    const member = createOwnMember(bare, 'Lead')
    // Nothing to press yet: "+ Add a reaction" waits for a score
    expect(tutorialProgress(member.draft, beginTutorial(member.draft, 'reaction')).steps[2]).toMatchObject({ step: 'add', target: null })
    expect(tutorialProgress(createDraft({ kind: 'retelling', name: 'Acme', prefix: 'acme' }), { skill: 'reaction', before: [] }).steps[0].step).toBe('own_member')
  })

  it('ticks each step as the author makes the choice, never for the Studio\'s starting values', () => {
    const member = createOwnMember(topic(), 'Head of Support')
    let draft = member.draft
    const tutorial = beginTutorial(draft, 'reaction')
    expect(tutorialProgress(draft, tutorial).steps[2].target).toEqual({ kind: 'add_reaction', memberId: member.id })

    const scores = Object.values(draft.content.scores)
    const added = addReaction(draft, member.id, { id: scores[0].id, name: scores[0].name })
    draft = added.draft
    // "New reaction", below 40, −3 to them: made, but nothing chosen yet
    expect(ticks(draft, tutorial)).toEqual({ a_score: true, own_member: true, add: true, when: false, feel: false, name: false })
    expect(tutorialProgress(draft, tutorial).steps[3].target).toEqual({ kind: 'reaction', id: added.id, field: 'condition', index: undefined })

    draft = setReactionCondition(draft, added.id, { target_type: 'score', target_id: scores[1].id, operator: '<', value: 30 }, scores[1].name)
    const rule = draft.content.stakeholder_reaction_rules[added.id]
    draft = putContent(draft, 'stakeholder_reaction_rules', { ...rule, stakeholder_changes: [{ stakeholder_id: member.id, delta: -6 }] })
    expect(ticks(draft, tutorial)).toMatchObject({ when: true, feel: true, name: false })

    draft = putContent(draft, 'stakeholder_reaction_rules', { ...draft.content.stakeholder_reaction_rules[added.id], name: 'Pager Fatigue' })
    const done = tutorialProgress(draft, tutorial)
    expect(done.done).toBe(true)
    expect(done.made).toEqual({ id: added.id, name: 'Pager Fatigue' })
  })

  it('reads only what\'s new since it began: an existing reaction doesn\'t count', () => {
    const member = createOwnMember(topic(), 'Head of Support')
    const scores = Object.values(member.draft.content.scores)
    const draft = addReaction(member.draft, member.id, { id: scores[0].id, name: scores[0].name }).draft
    expect(ticks(draft, beginTutorial(draft, 'reaction'))).toMatchObject({ add: false })
  })
})

describe('Add an aftershock', () => {
  it('asks for a move of your own, then a new aftershock on it with a change and a name', () => {
    let draft = topic()
    let tutorial = beginTutorial(draft, 'aftershock')
    expect(tutorialProgress(draft, tutorial).steps[0]).toEqual({ step: 'own_item', done: false, target: { kind: 'create', what: 'card' } })

    const card = createOwnCard(draft, 'Add a Second On-Call')
    draft = card.draft
    tutorial = beginTutorial(draft, 'aftershock')
    expect(tutorialProgress(draft, tutorial).steps[1].target).toEqual({ kind: 'add_aftershock', section: 'cards', itemId: card.id })

    const shock = addNewAftershock(draft, 'cards', card.id)
    draft = shock.draft
    expect(ticks(draft, tutorial)).toEqual({ own_item: true, add: true, change: false, name: false })

    const rest = Object.values(draft.content.scores)[1]
    draft = putContent(draft, 'delayed_effects', { ...draft.content.delayed_effects[shock.id], score_changes: [{ score_id: rest.id, delta: 4 }], name: 'Rested Rotation' })
    expect(tutorialProgress(draft, tutorial).done).toBe(true)
  })
})

describe('Couple two scores', () => {
  it('needs two scores, then a rule the author has set, then a name', () => {
    const one = createOwnScore(draftForNewTopic({ name: 'Solo', authors: [] }, []).draft, 'Uptime')!.draft
    expect(tutorialProgress(one, beginTutorial(one, 'coupling')).steps.slice(0, 2)).toEqual([
      { step: 'two_scores', done: false, target: { kind: 'create', what: 'score' } },
      { step: 'add', done: false, target: null },
    ])

    let draft = topic()
    const tutorial = beginTutorial(draft, 'coupling')
    expect(tutorialProgress(draft, tutorial).steps[1].target).toEqual({ kind: 'add_coupling' })
    const made = createOwnCoupling(draft)!
    draft = made.draft
    // The Studio's own: the first score below 25 cuts the second's gains to 70%
    expect(ticks(draft, tutorial)).toEqual({ two_scores: true, add: true, tune: false, name: false })
    draft = putContent(draft, 'coupling_rules', { ...draft.content.coupling_rules[made.id], threshold: 30, name: 'Tired Teams Ship Slower' })
    expect(tutorialProgress(draft, tutorial).done).toBe(true)
  })
})
