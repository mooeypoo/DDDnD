/**
 * Skill tutorials in the workspace (M4.33, D44): their words, and how an
 * editor starts one. Which steps are done is the authoring domain's
 * (`tutorialProgress`); this is what the Studio says about each.
 *
 * Editors start a tutorial where its skill is used ("Learn how" beside
 * "+ Add a reaction"), through `LEARN_SKILL`, which the workspace provides:
 * an editor shown elsewhere (an example, the guided round) simply has none.
 */

import { inject, type InjectionKey, type Ref } from 'vue'

import type { Skill, TutorialStepId } from '@/domains/authoring'

export const LEARN_SKILL: InjectionKey<Readonly<Ref<((skill: Skill) => void) | null>>> = Symbol('learn-skill')

/** The workspace's "start this tutorial": null in an example, in the guided round, or outside a workspace. */
export function useLearnSkill(): Readonly<Ref<((skill: Skill) => void) | null>> | null {
  return inject(LEARN_SKILL, null)
}

interface StepWords {
  title: string
  tip: string
}

export interface TutorialWords {
  title: string
  /** One line for the summary's list. */
  line: string
  intro: string
  steps: Partial<Record<TutorialStepId, StepWords>>
  /** What the author has made, once it's done. */
  done: (name: string) => string
}

export const TUTORIAL_WORDS: Record<Skill, TutorialWords> = {
  reaction: {
    title: 'Make a reaction',
    line: 'How a council member speaks up on their own, when a score crosses a line.',
    intro: 'A reaction is how a council member speaks up on their own: when a score crosses a line, their satisfaction changes, and maybe the scores too.',
    steps: {
      a_score: { title: 'Have a score.', tip: 'A reaction watches a score and speaks up when it crosses a line. Your subject needs one first.' },
      own_member: { title: 'Have a person of your own at the table.', tip: 'Reactions belong to your own council members. The game\'s people keep theirs.' },
      add: { title: 'Add a reaction.', tip: 'On their page, under How they react: + Add a reaction.' },
      when: { title: 'Say when they speak up.', tip: 'The score they watch and the line: "when Rest drops below 30".' },
      feel: { title: 'Say how they feel about it.', tip: 'Their satisfaction, up or down. Add a score change if their mood moves the system too.' },
      name: { title: 'Name it.', tip: 'A short name players see when it happens: "Pager Fatigue".' },
    },
    done: (name) => `You made a reaction: ${name}. It happens once a turn while its condition holds, after the card and any event.`,
  },
  aftershock: {
    title: 'Add an aftershock',
    line: 'A move catching up: a change that lands turns after the card or event that caused it.',
    intro: 'An aftershock is a move catching up: a change that lands some turns after the card or event that caused it. It\'s how a pack says "this pays off later", or "this bill comes due".',
    steps: {
      own_item: { title: 'Have a card or event of your own.', tip: 'Aftershocks go on your own moves. The game\'s keep theirs.' },
      add: { title: 'Add an aftershock to it.', tip: 'On its page, under Aftershocks: + New aftershock.' },
      change: { title: 'Say when it lands and what it changes.', tip: 'How many turns later, and a change to a score or to someone\'s satisfaction.' },
      name: { title: 'Name it.', tip: 'Players see it when it lands: "Rested Rotation".' },
    },
    done: (name) => `You added an aftershock: ${name}. When it lands, the table pauses and names it.`,
  },
  coupling: {
    title: 'Couple two scores',
    line: 'While one score is low, gains to another shrink: "you can\'t fix this while that is broken".',
    intro: 'A coupling rule ties two scores together: while one is low, gains to another shrink. It\'s how your subject says "you can\'t fix this while that is broken".',
    steps: {
      two_scores: { title: 'Have two scores.', tip: 'A rule watches one score and cuts gains to another.' },
      add: { title: 'Add a coupling rule.', tip: 'In the sidebar, under Rules of play: + Coupling rule.' },
      tune: { title: 'Choose the scores, the line and the cut.', tip: 'Which score, below what, cuts gains to which others, and by how much: "While Rest is below 30, gains to Uptime are cut to 50%."' },
      name: { title: 'Name it.', tip: 'A short name for the rule: "Tired Teams Ship Slower".' },
    },
    done: (name) => `You coupled two scores: ${name}. Only gains are cut; losses aren't changed.`,
  },
}

/** The button that does a "create" step for the author: the same words as the Studio's own. */
export const CREATE_WORDS = { member: '+ New member', card: '+ New card', score: '+ New score' } as const
