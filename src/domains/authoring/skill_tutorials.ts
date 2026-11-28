/**
 * Skill tutorials (M4.33, D44): short, Scratch-style walk-throughs of one
 * skill each, done in the author's own pack with the workspace's own
 * editors. Each step ticks from the draft itself, like the guided round:
 * the tutorial reads what the author made, never what they clicked.
 *
 * A tutorial remembers what the pack held when it started (`before`), so
 * "the reaction you're making" is the one that wasn't there then. A Studio
 * default ("New reaction", "below 40", a 70% cut) never ticks a step: the
 * step is done when the author has made the choice.
 *
 * A tutorial lives with the open workspace, not in the draft: starting or
 * stopping one is never an edit, an undo step or something to save.
 */

import type { StakeholderReactionRule } from '../content/model'
import { isOwnMember, COUNCIL_PLACEHOLDERS } from './council'
import { startingCondition } from './conditions'
import { AFTERSHOCK_PLACEHOLDER } from './aftershocks'
import { isOwn } from './deck'
import type { DraftPack } from './draft_pack'
import { scenarioRefs } from './draft_reading'
import { couplingInOrder, PLAY_RULE_PLACEHOLDERS } from './play_rules'

/** The skills there are tutorials for. */
export const SKILLS = ['reaction', 'aftershock', 'coupling'] as const
export type Skill = (typeof SKILLS)[number]

/** A tutorial in progress: which skill, and the ids its section held when it began. */
export interface SkillTutorial {
  skill: Skill
  before: string[]
}

/** The tutorials that make sense for this pack: coupling rules are a new subject's own (a retelling keeps the game's, D33). */
export function skillsFor(draft: Pick<DraftPack, 'kind'>): Skill[] {
  return SKILLS.filter((skill) => skill !== 'coupling' || draft.kind === 'new_topic')
}

const SECTION = { reaction: 'stakeholder_reaction_rules', aftershock: 'delayed_effects', coupling: 'coupling_rules' } as const

export function beginTutorial(draft: DraftPack, skill: Skill): SkillTutorial {
  return { skill, before: Object.keys(draft.content[SECTION[skill]]) }
}

export type TutorialStepId = 'a_score' | 'own_member' | 'own_item' | 'two_scores' | 'add' | 'when' | 'feel' | 'change' | 'tune' | 'name'

/**
 * Where a step is done in the workspace. `create` is one of the Studio's own
 * "+ New …" actions, for what the skill needs first; the `add_…` targets
 * point at the button that makes the skill's own thing, which the author
 * presses: making it is the skill.
 */
export type TutorialTarget =
  | { kind: 'create'; what: 'member' | 'card' | 'score' }
  | { kind: 'add_coupling' }
  | { kind: 'add_reaction'; memberId: string }
  | { kind: 'add_aftershock'; section: 'cards' | 'events'; itemId: string }
  | { kind: 'reaction'; id: string; field: string; index?: number }
  | { kind: 'aftershock'; id: string; field: string; index?: number }
  | { kind: 'coupling'; id: string; field: string }

export interface TutorialStep {
  step: TutorialStepId
  done: boolean
  /** Where to do it; null when there's nothing to go to yet (an earlier step comes first). */
  target: TutorialTarget | null
}

export interface TutorialProgress {
  skill: Skill
  steps: TutorialStep[]
  /** What the author is making in this tutorial, once it exists: its id and name. */
  made: { id: string; name: string } | null
  /** Every step done. */
  done: boolean
}

const named = (name: string | undefined, placeholder: string) => !!name?.trim() && name.trim() !== placeholder

/** How far the tutorial has come, read from the draft. */
export function tutorialProgress(draft: DraftPack, tutorial: SkillTutorial): TutorialProgress {
  const before = new Set(tutorial.before)
  const steps = tutorial.skill === 'reaction'
    ? reactionSteps(draft, before)
    : tutorial.skill === 'aftershock'
      ? aftershockSteps(draft, before)
      : couplingSteps(draft, before)
  return { skill: tutorial.skill, ...steps, done: steps.steps.every((step) => step.done) }
}

function reactionSteps(draft: DraftPack, before: Set<string>): Omit<TutorialProgress, 'skill' | 'done'> {
  const seated = scenarioRefs(draft, 'stakeholder_refs')
  const ownMembers = seated.filter((ref) => isOwnMember(draft, ref)).map((ref) => draft.content.stakeholders[ref.id])
  // The reaction being made: new since the start, on one of the author's own people
  const owner = ownMembers.find((member) => member.reaction_rule_refs.some((ref) => !before.has(ref.id)))
  const ruleRef = owner?.reaction_rule_refs.find((ref) => !before.has(ref.id))
  const rule = ruleRef ? draft.content.stakeholder_reaction_rules[ruleRef.id] : undefined
  const firstScore = scenarioRefs(draft, 'score_refs')[0]?.id ?? ''
  const fresh = startingCondition(firstScore)
  const there = (field: string, index?: number): TutorialTarget | null => (rule ? { kind: 'reaction', id: rule.id, field, index } : null)
  const member = owner ?? ownMembers[0]
  return {
    made: rule ? { id: rule.id, name: rule.name } : null,
    steps: [
      // A reaction watches a score: a new subject may not have one yet (a retelling has the game's)
      ...(draft.kind === 'new_topic' ? [{ step: 'a_score' as const, done: !!firstScore, target: firstScore ? null : { kind: 'create' as const, what: 'score' as const } }] : []),
      { step: 'own_member', done: ownMembers.length > 0, target: ownMembers.length > 0 ? null : { kind: 'create', what: 'member' } },
      { step: 'add', done: !!rule, target: member && firstScore ? { kind: 'add_reaction', memberId: member.id } : null },
      {
        step: 'when',
        done: !!rule && (rule.condition.target_id !== fresh.target_id || rule.condition.operator !== fresh.operator || rule.condition.value !== fresh.value),
        target: there('condition'),
      },
      { step: 'feel', done: !!rule && !feelsAsStarted(rule, owner?.id), target: there('stakeholder_changes', 0) },
      { step: 'name', done: !!rule && named(rule.name, COUNCIL_PLACEHOLDERS.reaction), target: there('name') },
    ],
  }
}

/** A reaction still at what the Studio starts it with (addReaction): −3 to its own member, and nothing else. */
function feelsAsStarted(rule: StakeholderReactionRule, memberId: string | undefined): boolean {
  const people = rule.stakeholder_changes ?? []
  return rule.score_changes.length === 0 && people.length === 1 && people[0].stakeholder_id === memberId && people[0].delta === -3
}

function aftershockSteps(draft: DraftPack, before: Set<string>): Omit<TutorialProgress, 'skill' | 'done'> {
  const ownItems = (['cards', 'events'] as const).flatMap((section) =>
    scenarioRefs(draft, section === 'cards' ? 'card_refs' : 'event_refs')
      .filter((ref) => isOwn(draft, section, ref))
      .map((ref) => ({ section, item: draft.content[section][ref.id] })))
  const holder = ownItems.find(({ item }) => item.delayed_effect_refs.some((ref) => !before.has(ref.id) && draft.content.delayed_effects[ref.id]))
  const effectRef = holder?.item.delayed_effect_refs.find((ref) => !before.has(ref.id) && draft.content.delayed_effects[ref.id])
  const effect = effectRef ? draft.content.delayed_effects[effectRef.id] : undefined
  const there = (field: string, index?: number): TutorialTarget | null => (effect ? { kind: 'aftershock', id: effect.id, field, index } : null)
  const on = holder ?? ownItems[0]
  return {
    made: effect ? { id: effect.id, name: effect.name } : null,
    steps: [
      { step: 'own_item', done: ownItems.length > 0, target: ownItems.length > 0 ? null : { kind: 'create', what: 'card' } },
      { step: 'add', done: !!effect, target: on ? { kind: 'add_aftershock', section: on.section, itemId: on.item.id } : null },
      { step: 'change', done: !!effect && (effect.score_changes.length > 0 || (effect.stakeholder_changes ?? []).length > 0), target: there('turns_until_resolution') },
      { step: 'name', done: !!effect && named(effect.name, AFTERSHOCK_PLACEHOLDER), target: there('name') },
    ],
  }
}

function couplingSteps(draft: DraftPack, before: Set<string>): Omit<TutorialProgress, 'skill' | 'done'> {
  const scores = scenarioRefs(draft, 'score_refs')
  const rule = couplingInOrder(draft).find((candidate) => !before.has(candidate.id))
  // What createOwnCoupling starts with: the first score below 25 cuts the second's gains to 70%
  const untouched = !!rule && rule.trigger_score_id === scores[0]?.id && rule.threshold === 25 && rule.gain_multiplier === 0.7
    && rule.affected_score_ids.length === 1 && rule.affected_score_ids[0] === (scores[1] ?? scores[0])?.id
  return {
    made: rule ? { id: rule.id, name: rule.name } : null,
    steps: [
      { step: 'two_scores', done: scores.length >= 2, target: scores.length >= 2 ? null : { kind: 'create', what: 'score' } },
      { step: 'add', done: !!rule, target: scores.length >= 2 ? { kind: 'add_coupling' } : null },
      { step: 'tune', done: !!rule && !untouched, target: rule ? { kind: 'coupling', id: rule.id, field: 'trigger_score_id' } : null },
      { step: 'name', done: !!rule && named(rule.name, PLAY_RULE_PLACEHOLDERS.coupling), target: rule ? { kind: 'coupling', id: rule.id, field: 'name' } : null },
    ],
  }
}

/** The next tutorial to offer once one is done: the next skill this pack has, never the same one. */
export function nextSkill(draft: Pick<DraftPack, 'kind'>, done: Skill): Skill | null {
  const skills = skillsFor(draft)
  return skills[skills.indexOf(done) + 1] ?? null
}
