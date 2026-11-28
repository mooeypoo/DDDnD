<template>
  <!--
    A skill tutorial in progress (M4.33, D44): Scratch-style, one skill, its
    steps ticking as the author makes things in their own pack. It stays at
    the top of the editor column as the author scrolls, so "Show me" never
    takes the next step out of view, and it shows only the step to do (all of
    them on request). Which steps are done is the domain's (tutorialProgress).
  -->
  <section class="tutorial" :aria-labelledby="'tutorial-title'" data-tutorial>
    <div class="tutorial-head">
      <span class="tutorial-kicker">Tutorial</span>
      <h2 id="tutorial-title" ref="heading" class="tutorial-title" tabindex="-1">{{ words.title }}</h2>
      <span class="tutorial-count" aria-live="polite">{{ progress.done ? 'Done' : `${doneCount} of ${progress.steps.length}` }}</span>
      <button type="button" class="link-button tutorial-close" @click="$emit('stop')">{{ progress.done ? 'Close' : 'Stop the tutorial' }}</button>
    </div>

    <template v-if="!progress.done">
      <!-- The intro until the first step done here; after that, the current step is enough -->
      <p v-if="doneCount === startedWith" class="tutorial-intro">{{ words.intro }}</p>
      <ol class="tutorial-steps" :class="{ 'is-open': allSteps }">
        <li
          v-for="(entry, index) in progress.steps"
          v-show="allSteps || index === current"
          :key="entry.step"
          class="tutorial-step"
          :class="{ 'is-done': entry.done, 'is-current': index === current }"
          :aria-current="index === current ? 'step' : undefined"
        >
          <span class="step-mark" aria-hidden="true">{{ entry.done ? '✓' : index + 1 }}</span>
          <span class="visually-hidden">{{ entry.done ? 'Done: ' : 'To do: ' }}</span>
          <span class="step-text">
            <strong>{{ words.steps[entry.step]?.title }}</strong>
            <span v-if="index === current" class="step-tip">{{ words.steps[entry.step]?.tip }}</span>
          </span>
          <span v-if="index === current && entry.target" class="step-action">
            <button type="button" class="button button-quiet" @click="$emit('go', entry.target)">{{ actionWords(entry.target) }}</button>
          </span>
        </li>
      </ol>
      <button type="button" class="link-button steps-toggle" :aria-expanded="allSteps" @click="allSteps = !allSteps">{{ allSteps ? 'Only the next step' : 'All the steps' }}</button>
    </template>

    <div v-else class="tutorial-done" role="status">
      <p><span class="done-mark" aria-hidden="true">✓</span> {{ words.done(progress.made?.name || 'yours') }}</p>
      <div class="done-actions">
        <button type="button" class="button button-quiet" @click="$emit('stop')">Keep building</button>
        <button v-if="next" type="button" class="button button-quiet" @click="$emit('start', next)">Next: {{ TUTORIAL_WORDS[next].title }}</button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import type { Skill, TutorialProgress, TutorialTarget } from '@/domains/authoring'
import { bringToTop } from '@studio/workspace/field_focus'
import { CREATE_WORDS, TUTORIAL_WORDS } from '@studio/workspace/skill_tutorial'

const props = defineProps<{ progress: TutorialProgress; next: Skill | null }>()
defineEmits<{ go: [target: TutorialTarget]; stop: []; start: [skill: Skill] }>()

const words = computed(() => TUTORIAL_WORDS[props.progress.skill])
const doneCount = computed(() => props.progress.steps.filter((step) => step.done).length)
/** What was already done when it began (a seat of your own, say): the intro shows until the author does a step. The workspace keys the panel by skill. */
const startedWith = doneCount.value
const allSteps = ref(false)
/** The first step not done: the one its tip and button are for. Earlier steps can be undone again, and then it's that one. */
const current = computed(() => props.progress.steps.findIndex((step) => !step.done))

const heading = ref<HTMLElement | null>(null)
/** Bring the tutorial into view and move focus to it, when it starts. */
function show() {
  if (!heading.value) return
  bringToTop(heading.value)
  heading.value.focus({ preventScroll: true })
}
defineExpose({ show })

function actionWords(target: TutorialTarget): string {
  return target.kind === 'create' ? CREATE_WORDS[target.what] : 'Show me'
}
</script>

<style scoped>
.tutorial {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  margin-bottom: 1.25rem;
  padding: 0.875rem 1.125rem;
  border: 1px solid rgba(108, 199, 187, 0.55);
  border-radius: 0.625rem;
  /* Opaque: the editor scrolls beneath it */
  background: linear-gradient(rgba(108, 199, 187, 0.08), rgba(108, 199, 187, 0.08)), var(--forge-panel);
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.45);
}

.steps-toggle {
  align-self: flex-start;
  font-size: 0.875rem;
}

.tutorial-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem 0.875rem;
}

.tutorial-kicker {
  font-size: 0.75rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--forge-teal);
}

.tutorial-title {
  margin: 0;
  font-family: var(--forge-font-heading);
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--forge-text-bright);
}

.tutorial-title:focus {
  outline: none;
}

.tutorial-title:focus-visible {
  box-shadow: var(--forge-focus);
}

.tutorial-count {
  font-size: 0.875rem;
  color: var(--forge-text-secondary);
}

.tutorial-close {
  margin-left: auto;
}

.tutorial-intro,
.tutorial-done p {
  margin: 0;
  max-width: 48rem;
}

.tutorial-steps {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.tutorial-step {
  display: grid;
  grid-template-columns: 1.5rem 1fr auto;
  align-items: start;
  gap: 0.625rem;
  padding: 0.375rem 0.5rem;
  border-radius: 0.375rem;
  color: var(--forge-text-secondary);
}

.tutorial-step.is-current {
  background: var(--forge-ground);
  color: var(--forge-text);
}

.tutorial-step.is-done strong {
  color: var(--forge-text-secondary);
  font-weight: 500;
}

.step-mark {
  display: inline-grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 50%;
  border: 1px solid var(--forge-hairline-strong);
  font-size: 0.8125rem;
}

.is-done .step-mark {
  border-color: var(--forge-up);
  color: var(--forge-up);
}

.is-current .step-mark {
  border-color: var(--forge-teal);
  color: var(--forge-teal);
}

.step-text {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

.step-text strong {
  color: var(--forge-text-bright);
}

.step-tip {
  font-size: 0.9375rem;
}

.tutorial-done {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.done-mark {
  color: var(--forge-up);
}

.done-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
}

@media (max-width: 40rem) {
  .tutorial-step {
    grid-template-columns: 1.5rem 1fr;
  }

  .step-action {
    grid-column: 2;
  }
}
</style>
