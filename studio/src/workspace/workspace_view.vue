<template>
  <div v-if="draft" class="workspace">
    <GuidedBar
      v-if="guided && draft.round"
      :draft="draft"
      :saveText="saveText"
      :saving="saveText === SAVE_WORDS.saving"
      :checksClean="canExport"
      @leave="$emit('leaveRound')"
      @goTo="(step) => updateDraft(goToRoundStep(draft!, step))"
    />
    <div v-else class="workspace-bar">
      <button type="button" class="button button-quiet" @click="$emit('leave')">{{ example ? '‹ Back' : '‹ Your packs' }}</button>
      <span class="bar-name">{{ draft.name || 'Untitled pack' }}</span>
      <KindPill :kind="draft.kind" />
      <!-- An example pack (M4.29): which release, and that it's for looking at -->
      <template v-if="example">
        <span class="kind-pill pill-example">Example · version {{ example.version }}</span>
        <span class="bar-example">View-only: look around, nothing here can change.</span>
        <!-- A new subject's example can start a pack of your own (M4.30): its one ember action -->
        <a v-if="example.kind === 'new_topic'" class="button button-primary bar-copy" href="#/new-from-example">Start a pack from this</a>
      </template>
      <!-- As wide as its longest message, so the buttons after it don't move while it saves (a click that leaves a field would miss) -->
      <span v-else class="bar-save" role="status" aria-live="polite">
        <span :class="{ working: saveText === SAVE_WORDS.saving }">{{ saveText }}</span>
        <span v-for="text in SAVE_TEXTS" :key="text" class="save-room" :class="{ working: text === SAVE_WORDS.saving }" aria-hidden="true">{{ text }}</span>
      </span>
      <div class="view-switch" role="group" aria-label="View">
        <button type="button" class="view-option" :aria-pressed="selection.kind === 'summary'" @click="select({ kind: 'summary' })">Summary</button>
        <button type="button" class="view-option" :aria-pressed="selection.kind !== 'summary'" @click="select(lastEdit)">Edit</button>
      </div>
      <!-- Undo and redo (M4.24): the whole pack, a step at a time; typing a name is one step -->
      <div v-if="!example" class="history" role="group" aria-label="History">
        <button type="button" class="button button-quiet" :disabled="!studio.undo.can_undo" :title="`Undo (${SHORTCUT} Z)`" :aria-keyshortcuts="KEYS.undo" @click="undoDraft">Undo</button>
        <button type="button" class="button button-quiet" :disabled="!studio.undo.can_redo" :title="`Redo (${SHORTCUT} Shift Z)`" :aria-keyshortcuts="KEYS.redo" @click="redoDraft">Redo</button>
        <span class="visually-hidden" role="status" aria-live="polite">{{ studio.undo.said }}</span>
      </div>
      <div class="bar-tools">
        <!-- A draft with a guided round in progress can go back to it (§5) -->
        <button v-if="inRound(draft)" type="button" class="button button-quiet" @click="$emit('resumeRound')">Back to the guided round</button>
        <ChecksButton
          :state="studio.check.state"
          :issues="studio.check.issues"
          :draft="draft"
          :notes="studio.notes"
          :full="councilRefs.length >= COUNCIL_SEATS"
          @goTo="goTo"
          @seat="(memberRef) => updateDraft(addToCouncil(draft!, memberRef))"
          @removeChange="(change) => updateDraft(removeChangesTo(draft!, change.section, change.id, change.stakeholderId))"
        />
        <!-- "Play it" (D15, §9.1): quiet, beside Export; its state shows here, not on a page -->
        <span v-if="playText" class="bar-play-status" :class="{ working: playing }" role="status">{{ playText }}</span>
        <button
          type="button"
          class="button button-quiet"
          :disabled="!PLAY_IT_LIVE || playing"
          :title="PLAY_IT_LIVE ? 'Play this pack in the game, in a tab of its own. Nothing is saved.' : 'Play it arrives with the Studio\'s launch.'"
          @click="playIt"
        >▶ Play it</button>
        <!-- The one ember action (§9); on the export page itself, the download is -->
        <button
          v-if="!example"
          type="button"
          class="button"
          :class="selection.kind === 'release' ? 'button-quiet' : 'button-primary'"
          :aria-current="selection.kind === 'release' ? 'page' : undefined"
          @click="select({ kind: 'release' })"
        >Export pack</button>
      </div>
    </div>

    <div class="workspace-body">
      <GuidedGuide
        v-if="guided && draft.round"
        class="contents contents-guide"
        :draft="draft"
        :step="draft.round.step"
        :selection="selection"
        :nameOf="itemName"
        :balance="studio.balance"
        :updating="rechecking"
        @select="select"
        @createMember="createMember"
        @createNew="createNew"
        @createScore="createScore"
        @createEnding="createEnding"
        @back="updateDraft(previousRoundStep(draft!))"
        @next="updateDraft(nextRoundStep(draft!))"
        @finish="finishTheRound"
      />
      <ContentsNav
        v-else
        ref="contentsNav"
        class="contents"
        :draft="draft"
        :selection="selection"
        :councilRefs="councilRefs"
        :decks="decks"
        :seats="COUNCIL_SEATS"
        :nameOf="nameOf"
        :toFillIn="fillIn"
        :changeCounts="changeCounts"
        :scores="ownScores"
        :showScores="draft.kind === 'new_topic' || ownScores.length > 0"
        :maxScores="SCORES_PER_SCENARIO"
        :endings="ownEndings"
        :showEndings="!usesGameContent(draft) || ownEndings.length > 0"
        :canAddEnding="ownEndings.length < ENDINGS_PER_SCENARIO"
        :rules="ownRules"
        :showRules="!usesGameContent(draft) || ownRules.length > 0"
        :canAddCoupling="canAddCoupling"
        :viewOnly="!!example"
        :shortcut="SHORTCUT"
        :shortcutKeys="KEYS.find"
        @select="select"
        @goTo="goTo"
        @createRule="createRule"
        @createScore="createScore"
        @createEnding="createEnding"
        @createMember="createMember"
        @createNew="createNew"
      />

      <main id="main" ref="editorArea" class="editor-area" tabindex="-1">
        <!-- An example is view-only (M4.29): one disabled fieldset turns off every field and button in every editor -->
        <fieldset class="view-frame" :disabled="!!example">
        <TutorialPanel
          v-if="tutorialNow"
          :key="tutorialNow.skill"
          ref="tutorialPanel"
          :progress="tutorialNow"
          :next="nextSkill(draft!, tutorialNow.skill)"
          @go="tutorialGo"
          @stop="tutorial = null"
          @start="startTutorial"
        />
        <GuidedPanel
          v-if="selection.kind === 'round'"
          :draft="draft"
          :step="selection.step"
          :checkState="studio.check.state"
          :issues="studio.check.issues"
          :checksClean="canExport"
          :playLive="PLAY_IT_LIVE"
          :playing="playing"
          :playText="playText"
          @createNew="createNew"
          @createScore="createScore"
          @createEnding="createEnding"
          @goTo="goTo"
          @play="playIt"
          @export="openGuidedExport"
        />
        <SummaryView
          v-else-if="selection.kind === 'summary'"
          :draft="draft"
          :example="example"
          :seats="COUNCIL_SEATS"
          :checkState="studio.check.state"
          :issues="studio.check.issues"
          :notes="studio.notes.length"
          :balance="studio.balance"
          @select="select"
          @createNew="createNew"
          @createMember="createMember"
          @createScore="createScore"
          @createEnding="createEnding"
        />
        <PackDetailsEditor v-else-if="selection.kind === 'details'" :draft="draft" @change="updateDraft" />
        <EndingsView
          v-else-if="selection.kind === 'endings'"
          :draft="draft"
          :names="{ scores: names.scores, stakeholders: Object.fromEntries(stakeholderOptions.map((option) => [option.id, option.name])) }"
          :canAdd="ownEndings.length < ENDINGS_PER_SCENARIO"
          @change="updateDraft"
          @open="select"
          @createEnding="createEnding"
        />
        <EndingEditor
          v-else-if="selection.kind === 'ending'"
          :draft="draft"
          :endingId="selection.id"
          :scoreOptions="scoreOptions"
          :memberOptions="stakeholderOptions"
          @change="updateDraft"
          @open="select"
          @removed="select({ kind: 'endings' })"
        />
        <ClassEditor
          v-else-if="selection.kind === 'class'"
          :draft="draft"
          :classId="selection.id"
          :scoreOptions="scoreOptions"
          @change="updateDraft"
          @removed="select({ kind: 'summary' })"
        />
        <ChallengeEditor
          v-else-if="selection.kind === 'challenge'"
          :draft="draft"
          :challengeId="selection.id"
          :scoreOptions="scoreOptions"
          @change="updateDraft"
          @removed="select({ kind: 'summary' })"
        />
        <CouplingEditor
          v-else-if="selection.kind === 'coupling'"
          :draft="draft"
          :couplingId="selection.id"
          :scoreOptions="scoreOptions"
          @change="updateDraft"
          @removed="select({ kind: 'summary' })"
        />
        <ScoreEditor
          v-else-if="selection.kind === 'score'"
          :draft="draft"
          :scoreId="selection.id"
          @change="updateDraft"
          @open="select"
          @removed="select({ kind: 'summary' })"
        />
        <ScenarioEditor
          v-else-if="selection.kind === 'scenario' && selectedScenario"
          :scenario="selectedScenario"
          :scoreNames="names.scores"
          :copied="draft.kind === 'retelling'"
          @change="(scenario) => updateDraft(putContent(draft!, 'scenarios', scenario))"
        />
        <CouncilView
          v-else-if="selection.kind === 'council'"
          :draft="draft"
          :councilRefs="councilRefs"
          :names="names.stakeholders"
          @change="updateDraft"
          @open="(memberRef) => select({ kind: 'member', ref: memberRef })"
          @createMember="createMember"
        />
        <MemberView
          v-else-if="selection.kind === 'member'"
          :key="'member'"
          :memberRef="selection.ref"
          :draft="draft"
          :scoreOptions="scoreOptions"
          :stakeholderOptions="stakeholderOptions"
          :changes="studio.memberChanges[selection.ref.id] ?? []"
          :updating="rechecking"
          :gameMembers="usesGameContent(draft) ? gameMembers : []"
          :seatsLeft="COUNCIL_SEATS - councilRefs.length"
          :deckChoices="deckChoices"
          @change="updateDraft"
          @settle="settleOpen"
          @select="afterMemberChange"
          @open="select"
        />
        <DeckItemView
          v-else-if="selection.kind === 'item'"
          :key="selection.section"
          :section="selection.section"
          :itemRef="selection.ref"
          :draft="draft"
          :scoreOptions="scoreOptions"
          :stakeholderOptions="stakeholderOptions"
          :gameMembers="usesGameContent(draft) ? gameMembers : []"
          :seatsLeft="COUNCIL_SEATS - councilRefs.length"
          :balance="studio.balance"
          :updating="rechecking"
          @change="updateDraft"
          @settle="settleOpen"
          @select="afterItemChange"
        />
        <DeckAddView v-else-if="selection.kind === 'add'" :section="selection.section" :draft="draft" @change="updateDraft" />
        <ReleaseView v-else-if="selection.kind === 'release'" :draft="draft" :part="selection.part" :checksClean="canExport" :checking="rechecking" @export="exportPack" @change="updateDraft" />
        </fieldset>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, reactive, ref, watch } from 'vue'

import { addToCouncil, aftershockUsers, finishRound, goToRoundStep, inRound, nextRoundStep, previousRoundStep, type RoundStep, isOwn as isOwnItem, COUPLING_PER_SCENARIO, couplingInOrder, createOwnChallenge, createOwnClass, createOwnCoupling, createOwnEnding, createOwnScore, endingsInOrder, ENDINGS_PER_SCENARIO, isFallback, usesGameContent, newestOfEach, SCORES_PER_SCENARIO, toFillIn, COUNCIL_SEATS, createOwnCard, createOwnEvent, createOwnMember, isOwn, isOwnMember, memberOfReaction, PLACEHOLDER_NAMES, putContent, removeChangesTo, resolveNames as resolveRefNames, scenarioRefs, type DeckSection, type DraftPack } from '@/domains/authoring'
import type { VersionRef } from '@/domains/content/model'
import { listBaseRefs, loadFirstParty } from '@studio/content/first_party'
import { PLAY_IT_LIVE, type PlayStatus } from '@studio/content/game_preview'
import { exportCurrentDraft, playCurrentDraft, redoDraft, studio, undoDraft, updateDraft, type ExportFormat } from '@studio/state/studio_state'
import ChecksButton from '@studio/workspace/checks_button.vue'
import type { IssueTarget } from '@studio/workspace/checks_panel.vue'
import { centreIn, fieldElement } from '@studio/workspace/field_focus'
import ContentsNav from '@studio/workspace/contents_nav.vue'
import CouncilView from '@studio/workspace/council_view.vue'
import DeckAddView from '@studio/workspace/deck_add_view.vue'
import DeckItemView from '@studio/workspace/deck_item_view.vue'
import MemberView from '@studio/workspace/member_view.vue'
import PackDetailsEditor from '@studio/workspace/pack_details_editor.vue'
import ReleaseView from '@studio/workspace/release_view.vue'
import ScenarioEditor from '@studio/workspace/scenario_editor.vue'
import { stillThere, type Selection } from '@studio/workspace/selection'
import SummaryView from '@studio/workspace/summary_view.vue'
import ScoreEditor from '@studio/workspace/score_editor.vue'
import EndingEditor from '@studio/workspace/ending_editor.vue'
import EndingsView from '@studio/workspace/endings_view.vue'
import ChallengeEditor from '@studio/workspace/challenge_editor.vue'
import KindPill from '@studio/components/kind_pill.vue'
import GuidedBar from '@studio/guided/guided_bar.vue'
import GuidedGuide from '@studio/guided/guided_guide.vue'
import GuidedPanel from '@studio/guided/guided_panel.vue'
import TutorialPanel from '@studio/workspace/tutorial_panel.vue'
import { LEARN_SKILL } from '@studio/workspace/skill_tutorial'
import { beginTutorial, nextSkill, tutorialProgress, type Skill, type SkillTutorial, type TutorialTarget } from '@/domains/authoring'
import ClassEditor from '@studio/workspace/class_editor.vue'
import CouplingEditor from '@studio/workspace/coupling_editor.vue'

const props = withDefaults(defineProps<{ guided?: boolean }>(), { guided: false })

/** The shortcuts (M4.24, §10): with Ctrl or ⌘, never a single key that fires while typing. */
const APPLE = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const SHORTCUT = APPLE ? '⌘' : 'Ctrl'
const KEYS = APPLE
  ? { undo: 'Meta+Z', redo: 'Meta+Shift+Z', find: 'Meta+K' }
  : { undo: 'Control+Z', redo: 'Control+Shift+Z Control+Y', find: 'Control+K' }

/** True where the browser's own undo belongs: inside a text field, Ctrl Z takes back the typing. */
function typingIn(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null
  if (!element) return false
  return element.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName)
}

function onKeydown(event: KeyboardEvent) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return
  const key = event.key.toLowerCase()
  if (key === 'k') {
    // Find, from anywhere, even mid-typing: it moves focus, it doesn't edit
    event.preventDefault()
    findInPack()
    return
  }
  if (typingIn(event.target)) return
  if (key === 'z' && !event.shiftKey) {
    event.preventDefault()
    undoDraft()
  } else if ((key === 'z' && event.shiftKey) || key === 'y') {
    event.preventDefault()
    redoDraft()
  }
}
const contentsNav = ref<{ focusFilter: () => void } | null>(null)
/** Find (M4.24): the sidebar's filter. The guided round's guide takes the sidebar's place, so there it's not offered. */
function findInPack() {
  contentsNav.value?.focusFilter()
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
const emit = defineEmits<{ leave: []; leaveRound: []; resumeRound: [] }>()

type NameSection = 'scores' | 'stakeholders' | 'cards' | 'events'

const draft = computed(() => studio.current?.draft ?? null)
const scenarios = computed(() => Object.values(draft.value?.content.scenarios ?? {}))
/** A pack opens on its summary: where it stands and where to go next (slice 4). */
const selection = ref<Selection>({ kind: 'summary' })
/** What "Edit" goes back to: the last editor open, or the first scenario. */
const lastEdit = ref<Selection>(scenarios.value[0] ? { kind: 'scenario', id: scenarios.value[0].id } : { kind: 'details' })
const selectedScenario = computed(() => (selection.value.kind === 'scenario' ? draft.value?.content.scenarios[selection.value.id] : undefined))

const editorArea = ref<HTMLElement | null>(null)

/** Open an editor. Each opens at its top, since the editor column scrolls on its own. */
function select(next: Selection) {
  selection.value = next
  if (next.kind !== 'summary') lastEdit.value = next
  editorArea.value?.scrollTo?.({ top: 0 })
}

async function openGuidedExport() {
  select({ kind: 'release' })
  await nextTick()
  if (selection.value.kind === 'release' && document.activeElement === document.body) {
    editorArea.value?.querySelector<HTMLElement>('#release-title')?.focus()
  }
}

/**
 * A new item's id followed its name (on leaving the name field): part of
 * naming it (one undo step, M4.24), and the same item stays open where it
 * is. Opening it afresh would scroll to the top mid-click, and the click
 * that left the field would land on nothing (M4.25's walk).
 */
function settleOpen(next: DraftPack, ref?: VersionRef) {
  updateDraft(next, { sameStep: true })
  const current = selection.value
  if (!ref) return
  if (current.kind === 'item') selection.value = { ...current, ref }
  else if (current.kind === 'member') selection.value = { kind: 'member', ref }
  lastEdit.value = selection.value
}

/** Undo can take back what's open (a new card, say): then the summary opens instead of an empty editor. */
watch(() => draft.value, (current) => {
  if (current && !stillThere(current, selection.value)) select({ kind: 'summary' })
})

/** A release can give the open card, event or member a new version (M4.7): stay on it. */
watch(() => draft.value?.content, (content) => {
  const current = selection.value
  if (!content || (current.kind !== 'item' && current.kind !== 'member')) return
  const own = (current.kind === 'item' ? content[current.section] : content.stakeholders)[current.ref.id]
  if (own && own.version !== current.ref.version) select({ ...current, ref: { id: own.id, version: own.version } })
})

/** "Go to it" from the checks: open the editor, then move focus to the field the problem is about (M4.23). */
async function goTo(target: IssueTarget) {
  const { field, ...where } = target
  let subject: string | undefined
  if (where.kind === 'reaction') {
    // A reaction is edited on its member's page
    const owner = draft.value ? memberOfReaction(draft.value, where.id) : null
    select(owner ? { kind: 'member', ref: { id: owner.id, version: owner.version } } : { kind: 'council' })
    if (owner) subject = `stakeholder_reaction_rules/${where.id}`
  } else if (where.kind === 'aftershock') {
    // An aftershock is edited on a card or event that has it
    const user = draft.value ? aftershockUsers(draft.value, where.ref)[0] : undefined
    if (!user) return
    select({ kind: 'item', section: user.section, ref: { id: user.id, version: draft.value!.content[user.section][user.id].version } })
    subject = `delayed_effects/${where.ref.id}`
  } else {
    select(where)
  }
  await nextTick()
  const found = editorArea.value ? fieldElement(editorArea.value, { subject, field }) : null
  // In the middle of the window, not on its bottom edge: what's around the field says what it's for
  if (!found || !editorArea.value) return
  found.focus({ preventScroll: true })
  centreIn(editorArea.value, found)
}

/** A council member's name: the draft's own (live as it's edited), else the game's. */
function memberName(ref: VersionRef): string {
  if (draft.value && isOwnMember(draft.value, ref)) return draft.value.content.stakeholders[ref.id].name || 'Unnamed council member'
  return names.stakeholders[ref.id] ?? ref.id
}

/** "+ New member": made, seated, and opened with its name ready to type. */
async function createMember() {
  if (!draft.value) return
  const made = createOwnMember(draft.value)
  updateDraft(made.draft)
  select({ kind: 'member', ref: { id: made.id, version: 1 } })
  await focusEditor()
  ;(document.activeElement as HTMLInputElement | null)?.select?.()
}

/** After a new member's id settles (stay on them) or they leave the table (back to the council). */
function afterMemberChange(ref: VersionRef | null) {
  select(ref ? { kind: 'member', ref } : { kind: 'council' })
}

/** A card's or event's name: the draft's own (live as it's edited), else the game's. */
function itemName(section: DeckSection, ref: VersionRef): string {
  const fallback = section === 'cards' ? 'Untitled card' : 'Untitled event'
  if (draft.value && isOwn(draft.value, section, ref)) return draft.value.content[section][ref.id].name || fallback
  return names[section][ref.id] ?? ref.id
}

/** Any item's name, for the sidebar. */
function nameOf(section: 'stakeholders' | DeckSection, ref: VersionRef): string {
  return section === 'stakeholders' ? memberName(ref) : itemName(section, ref)
}

async function focusEditor(selector = '.editor-area input, .editor-area textarea') {
  await nextTick()
  document.querySelector<HTMLElement>(selector)?.focus()
}

/** The pack's own scores, in the first scenario's order (M4.17). */
const ownScores = computed(() => (draft.value ? scenarioRefs(draft.value, 'score_refs').filter((ref) => draft.value!.content.scores[ref.id]).map((ref) => ({ id: ref.id, name: draft.value!.content.scores[ref.id].name })) : []))

/** The pack's own endings, in the order the game tries them (M4.18). */
const ownEndings = computed(() => (draft.value ? endingsInOrder(draft.value).map((ending) => ({ id: ending.id, name: ending.name, fallback: isFallback(ending) })) : []))

/** "+ New ending": made first in the order, with a condition to start from, and opened with its name ready to type. */
async function createEnding() {
  if (!draft.value) return
  const made = createOwnEnding(draft.value)
  if (!made) return
  updateDraft(made.draft)
  select({ kind: 'ending', id: made.id })
  await focusEditor()
  ;(document.activeElement as HTMLInputElement | null)?.select?.()
}

/** A topic's own rules of play (M4.19): classes, challenges, then coupling rules in the scenarios' order. */
const ownRules = computed(() => {
  if (!draft.value) return []
  const { classes, challenge_modifiers } = draft.value.content
  return [
    ...Object.values(classes).map((item) => ({ kind: 'class' as const, id: item.id, name: item.name })),
    ...Object.values(challenge_modifiers).map((item) => ({ kind: 'challenge' as const, id: item.id, name: item.name })),
    ...couplingInOrder(draft.value).map((item) => ({ kind: 'coupling' as const, id: item.id, name: item.name })),
  ]
})
const canAddCoupling = computed(() => !!draft.value && scenarioRefs(draft.value, 'score_refs').length > 0
  && Object.values(draft.value.content.scenarios).every((scenario) => (scenario.coupling_rule_refs?.length ?? 0) < COUPLING_PER_SCENARIO))

/** "+ Class" / "+ Challenge" / "+ Coupling rule": made, and opened with its name ready to type. */
async function createRule(kind: 'class' | 'challenge' | 'coupling') {
  if (!draft.value) return
  const made = kind === 'class' ? createOwnClass(draft.value) : kind === 'challenge' ? createOwnChallenge(draft.value) : createOwnCoupling(draft.value)
  if (!made) return
  updateDraft(made.draft)
  select({ kind, id: made.id })
  await focusEditor()
  ;(document.activeElement as HTMLInputElement | null)?.select?.()
}

/**
 * The guided round (§5): each step opens the editor it's about, or the
 * round's own panel. Its first own member, card or event, when it has one.
 */
function roundSelection(step: RoundStep): Selection {
  const current = draft.value!
  const own = (section: DeckSection, field: 'card_refs' | 'event_refs') => scenarioRefs(current, field).find((ref) => isOwnItem(current, section, ref))
  switch (step) {
    case 'world':
      return { kind: 'details' }
    case 'scenario':
      return scenarios.value[0] ? { kind: 'scenario', id: scenarios.value[0].id } : { kind: 'details' }
    case 'council': {
      const member = scenarioRefs(current, 'stakeholder_refs').find((ref) => isOwnMember(current, ref))
      return member ? { kind: 'member', ref: member } : { kind: 'council' }
    }
    case 'cards': {
      const card = own('cards', 'card_refs')
      return card ? { kind: 'item', section: 'cards', ref: card } : { kind: 'round', step }
    }
    case 'surprises': {
      const event = own('events', 'event_refs')
      return event ? { kind: 'item', section: 'events', ref: event } : { kind: 'round', step }
    }
    case 'deck':
      return { kind: 'add', section: 'cards' }
    // A topic's own steps (§5): its first score, its first ending of its own, its first class
    case 'scores': {
      const [score] = scenarioRefs(current, 'score_refs')
      return score ? { kind: 'score', id: score.id } : { kind: 'round', step }
    }
    case 'endings': {
      const ending = endingsInOrder(current).find((item) => !isFallback(item))
      return ending ? { kind: 'ending', id: ending.id } : { kind: 'round', step }
    }
    case 'class': {
      const [playerClass] = Object.values(current.content.classes)
      return playerClass ? { kind: 'class', id: playerClass.id } : { kind: 'round', step }
    }
    default:
      return { kind: 'round', step }
  }
}

/** A step opened (from the strip, Next or Back, or on arriving): show what it's about. */
// Watched as one string: a new array each time would fire on every edit, and reopen the step's default
watch(() => `${props.guided ? 'guided' : ''}:${draft.value?.round?.step ?? ''}`, () => {
  const step = draft.value?.round?.step
  if (!props.guided || !draft.value) return
  if (!step) {
    emit('leaveRound')
    return
  }
  select(roundSelection(step))
}, { immediate: true })

/** "Finish the round": an ordinary draft again, opened on its summary. */
function finishTheRound() {
  if (!draft.value) return
  updateDraft(finishRound(draft.value))
  select({ kind: 'summary' })
  emit('leaveRound')
}

/** "+ New score": made, tracked by every scenario, and opened with its name ready to type. */
async function createScore() {
  if (!draft.value) return
  const made = createOwnScore(draft.value)
  if (!made) return
  updateDraft(made.draft)
  select({ kind: 'score', id: made.id })
  await focusEditor()
  ;(document.activeElement as HTMLInputElement | null)?.select?.()
}

/** "+ New card" / "+ New event": made, added to the deck, and opened with its name ready to type. */
async function createNew(section: DeckSection) {
  if (!draft.value) return
  const made = section === 'cards' ? createOwnCard(draft.value, PLACEHOLDER_NAMES.cards) : createOwnEvent(draft.value, PLACEHOLDER_NAMES.events)
  updateDraft(made.draft)
  select({ kind: 'item', section, ref: { id: made.id, version: 1 } })
  await focusEditor()
  ;(document.activeElement as HTMLInputElement | null)?.select?.()
}

/** After "make my own version" (open the copy) or taking an item out (back to its group). */
function afterItemChange(ref: VersionRef | null) {
  const current = selection.value
  if (current.kind !== 'item') return
  select(ref ? { kind: 'item', section: current.section, ref } : { kind: 'add', section: current.section })
}

/** Display names for what the scenarios reference: the draft's own content first, then the game's. */
const names = reactive<Record<NameSection, Record<string, string>>>({ scores: {}, stakeholders: {}, cards: {}, events: {} })

async function resolveNames() {
  const current = draft.value
  if (!current) return
  const { base } = await loadFirstParty()
  const fields: Record<NameSection, 'score_refs' | 'stakeholder_refs' | 'card_refs' | 'event_refs'> = {
    scores: 'score_refs', stakeholders: 'stakeholder_refs', cards: 'card_refs', events: 'event_refs',
  }
  for (const section of Object.keys(fields) as NameSection[]) {
    names[section] = await resolveRefNames(current, section, scenarioRefs(current, fields[section]), base)
  }
}

watch(() => scenarios.value.map((scenario) => [scenario.score_refs, scenario.stakeholder_refs, scenario.card_refs, scenario.event_refs]), () => void resolveNames(), { immediate: true, deep: true })

/** The scenarios' council, cards and events, in deck order. */
function refsOf(field: 'stakeholder_refs' | 'card_refs' | 'event_refs'): VersionRef[] {
  return draft.value ? scenarioRefs(draft.value, field) : []
}
const councilRefs = computed(() => refsOf('stakeholder_refs'))
const decks = computed(() => [
  { section: 'cards' as const, title: 'Cards', singular: 'card', refs: refsOf('card_refs') },
  { section: 'events' as const, title: 'Events', singular: 'event', refs: refsOf('event_refs') },
])
const scoreOptions = computed(() => [...new Set(scenarios.value.flatMap((scenario) => scenario.score_refs.map((ref) => ref.id)))]
  .map((id) => ({ id, name: names.scores[id] ?? id })))
const stakeholderOptions = computed(() => councilRefs.value.map((ref) => ({ id: ref.id, name: memberName(ref) })))

/** The deck's cards and events by name, whose each is (the domain's isOwn), for a member's page to connect from. */
const deckChoices = computed(() => decks.value.flatMap((deck) => deck.refs.map((ref) => ({ section: deck.section, ref, name: itemName(deck.section, ref), own: isOwn(draft.value!, deck.section, ref) }))))

/** The game's council members who aren't seated, by name: a picker can seat one and connect them (slice 3b). */
const gameMembers = ref<Array<{ ref: VersionRef; name: string }>>([])

async function loadGameMembers() {
  const seated = new Set(councilRefs.value.map((ref) => ref.id))
  const { base } = await loadFirstParty()
  const refs = (await listBaseRefs('stakeholders')).filter((ref) => !seated.has(ref.id))
  // The newest version of each, as the council notes seat them
  const newest = newestOfEach(refs)
  gameMembers.value = await Promise.all(newest.map(async (ref) => ({ ref, name: await base.loadStakeholder(ref).then((member) => member.name, () => ref.id) })))
}

watch(() => councilRefs.value.map((ref) => ref.id).join(','), () => void loadGameMembers(), { immediate: true })

const SAVE_WORDS = { saved: 'Saved in this browser', saving: 'Saving…', unsaved: 'Saving…', failed: "Couldn't save" } as const
const NOT_KEPT = 'Not kept: export to save'
const SAVE_TEXTS = [...new Set([...Object.values(SAVE_WORDS), NOT_KEPT])]
const saveText = computed(() => (studio.persistent ? SAVE_WORDS[studio.save] : NOT_KEPT))

/** The author's own items still to fill in, as sidebar keys ("cards/ours_x"), from the domain. */
const fillIn = computed(() => new Set(draft.value ? toFillIn(draft.value).map((item) => `${item.section}/${item.ref.id}`) : []))
/** How many cards, events, aftershocks and reactions change each member, from the last check. */
const changeCounts = computed(() => Object.fromEntries(Object.entries(studio.memberChanges).map(([id, sources]) => [id, sources.length])))

/** "Play it": what happened, in the toolbar (D15). */
const playing = ref(false)
const playText = ref(PLAY_IT_LIVE ? '' : 'Play it arrives with the launch')

const PLAY_WORDS: Record<PlayStatus['state'], string> = {
  opening: 'Opening the game…',
  playing: "Playing in the game's tab",
  refused: "The game refused it: see its tab",
  no_answer: "The game didn't answer: press Play it again",
  blocked: "Your browser blocked the game's tab: allow pop-ups here",
}

async function playIt() {
  playing.value = true
  playText.value = 'Preparing the pack…'
  try {
    const issues = await playCurrentDraft((status) => {
      playText.value = PLAY_WORDS[status.state]
    })
    if (issues.length > 0) playText.value = 'Fix what the checks list first'
  } finally {
    playing.value = false
  }
}

/** The example pack open, view-only (M4.29), if it is one. */
const example = computed(() => studio.current?.example ?? null)

/** The pack is being checked again after an edit: what the last check found is out of date. */
const rechecking = computed(() => studio.check.state === 'checking')
const canExport = computed(() => studio.check.state === 'done' && studio.check.issues.length === 0)

/**
 * A skill tutorial (M4.33, D44): kept with the open workspace, never in the
 * draft, so starting or stopping one is never an edit. Editors start one
 * where the skill is used (LEARN_SKILL); none in an example or the round.
 */
const tutorial = ref<SkillTutorial | null>(null)
const tutorialNow = computed(() => (tutorial.value && draft.value ? tutorialProgress(draft.value, tutorial.value) : null))
const tutorialPanel = ref<{ show: () => void } | null>(null)
watch(() => studio.current?.draft_id, () => { tutorial.value = null })

async function startTutorial(skill: Skill) {
  if (!draft.value) return
  tutorial.value = beginTutorial(draft.value, skill)
  await nextTick()
  tutorialPanel.value?.show()
}
provide(LEARN_SKILL, computed(() => (props.guided || example.value ? null : startTutorial)))

/** A tutorial step's button: one of the Studio's "+ New …", or "Show me" (the page, then the field or the button to press). */
async function tutorialGo(target: TutorialTarget) {
  const current = draft.value
  if (!current) return
  if (target.kind === 'create') {
    if (target.what === 'member') await createMember()
    else if (target.what === 'card') await createNew('cards')
    else await createScore()
    return
  }
  if (target.kind === 'reaction') return goTo({ kind: 'reaction', id: target.id, field: { field: target.field, index: target.index } })
  if (target.kind === 'aftershock') {
    const shock = current.content.delayed_effects[target.id]
    if (shock) await goTo({ kind: 'aftershock', ref: { id: shock.id, version: shock.version }, field: { field: target.field, index: target.index } })
    return
  }
  if (target.kind === 'coupling') return goTo({ kind: 'coupling', id: target.id, field: { field: target.field } })
  // The skill's own button, for the author to press
  let action = 'add-coupling'
  if (target.kind === 'add_reaction') {
    const member = current.content.stakeholders[target.memberId]
    select({ kind: 'member', ref: { id: member.id, version: member.version } })
    action = 'add-reaction'
  } else if (target.kind === 'add_aftershock') {
    const item = current.content[target.section][target.itemId]
    select({ kind: 'item', section: target.section, ref: { id: item.id, version: item.version } })
    action = 'add-aftershock'
  }
  await nextTick()
  const button = document.querySelector<HTMLElement>(`[data-action="${action}"]`)
  if (!button) return
  button.focus({ preventScroll: true })
  if (editorArea.value?.contains(button)) centreIn(editorArea.value, button)
  else button.scrollIntoView?.({ block: 'nearest' })
}

/** Download a release (M4.7); the release page says how it went. */
async function exportPack(version: string, format: ExportFormat, done: (ok: boolean) => void) {
  try {
    done((await exportCurrentDraft(version, format)).length === 0)
  } catch {
    done(false)
  }
}

</script>

<style scoped>
/*
 * The workspace fills the window below the header, and each column scrolls
 * on its own (the UI/UX audit, D23): the toolbar, the contents and the
 * editor never scroll each other out of view.
 */
.workspace {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.workspace-bar {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.875rem;
  padding: 0.625rem 1.5rem;
  border-bottom: 1px solid var(--forge-hairline);
  background: var(--forge-rail);
}

.bar-name {
  font-size: 1.0625rem;
  font-weight: 600;
  color: var(--forge-text-bright);
}

.bar-save {
  display: inline-grid;
  font-size: 0.875rem;
  color: var(--forge-text-secondary);
}

.bar-save > * {
  grid-area: 1 / 1;
}

.save-room {
  visibility: hidden;
}

.view-switch {
  display: flex;
  margin-left: 0.5rem;
  border: 1px solid var(--forge-hairline-strong);
  border-radius: 999px;
  overflow: hidden;
}

.view-option {
  min-height: 2.25rem;
  padding: 0 0.875rem;
  border: none;
  background: transparent;
  color: var(--forge-text);
  font-family: var(--forge-font-body);
  font-size: 0.875rem;
  cursor: pointer;
}

.view-option[aria-pressed='true'] {
  background: rgba(212, 184, 96, 0.18);
  color: var(--forge-text-bright);
  font-weight: 600;
}

.bar-play-status {
  font-size: 0.875rem;
  color: var(--forge-text-secondary);
}

.history {
  display: flex;
  gap: 0.375rem;
}

.bar-tools {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.workspace-body {
  flex: 1;
  min-height: 0;
  display: flex;
}

.contents {
  flex: 0 0 17.5rem;
  overflow-y: auto;
  border-right: 1px solid var(--forge-hairline);
  background: var(--forge-rail);
}

.contents-guide {
  /* The round's guide reads as prose beside the editor (§5's mockup), so it's wider than the sidebar */
  flex-basis: 26rem;
}

.editor-area {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  padding: 1.75rem 2.25rem 2.5rem;
}

.editor-area:focus {
  outline: none;
}

/* Only there to switch the editors off for an example: no box of its own */
.view-frame {
  margin: 0;
  padding: 0;
  border: none;
  min-inline-size: 0;
}

.pill-example {
  color: var(--forge-text-secondary);
}

.bar-copy {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
}

.bar-example {
  font-size: 0.875rem;
  color: var(--forge-text-secondary);
}

/* A narrow window (a tablet held upright): the contents above the editor, the page scrolling as one */
@media (max-width: 48rem) {
  .workspace-body {
    flex-direction: column;
    min-height: auto;
  }

  .contents {
    flex: none;
    max-height: 18rem;
    border-right: none;
    border-bottom: 1px solid var(--forge-hairline);
  }

  .contents-guide {
    max-height: none;
  }

  .editor-area {
    overflow-y: visible;
    padding: 1.25rem 1.25rem 2rem;
  }
}
</style>
