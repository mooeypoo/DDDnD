<template>
  <!--
    Share it (M4.31, D42): the two ways players get a pack, both ending in the
    game's "Import a pack", and a check of the link an author means to give
    them, by the game's own rule (ADR 0003). The rules are the authoring
    domain's (shareGuide, checkShareLink); this only shows them.
  -->
  <section class="editor-section share" aria-labelledby="share-title">
    <h2 id="share-title" ref="heading" class="editor-section-title" tabindex="-1">Share it</h2>
    <p class="share-lead">
      Players get your pack in one of two ways. Both end in the game's Community bazaar, under <strong>Import a pack</strong>.
    </p>

    <div class="ways">
      <section class="way" aria-labelledby="share-file">
        <h3 id="share-file" class="way-title">Send the file</h3>
        <p class="way-when">The quickest way, for a workshop or a few people.</p>
        <ol class="way-steps">
          <li><strong>Download version {{ guide.version }}</strong> (above) and send <code>{{ guide.file_name }}</code> by email, chat, or a shared drive.</li>
          <li>Players open the bazaar, choose <strong>Import a pack</strong>, then <strong>Choose a .dddnd-pack.json file</strong>.</li>
        </ol>
        <p class="field-hint">Nothing is uploaded anywhere: the file goes only where you send it. For a new version, send the new file.</p>
      </section>

      <section class="way" aria-labelledby="share-github">
        <h3 id="share-github" class="way-title">Put it on GitHub</h3>
        <p class="way-when">One link for anyone, and every version you release stays available.</p>
        <ol class="way-steps">
          <li><strong>Download as a zip for GitHub</strong> (above) and unzip it. The folder <code>{{ guide.folder }}</code> is your pack, with a README.</li>
          <li>Add that folder to a <strong>public</strong> repository on GitHub.</li>
          <li>Make a release with the tag <code>{{ guide.tag }}</code>.</li>
          <li>
            Give players the link to its <code>manifest.json</code>, pinned to that tag:
            <code class="link-shape">{{ guide.link_shape }}</code>
            On GitHub, open <code>manifest.json</code> at the tag and choose <strong>Raw</strong>: that page's address is the link.
          </li>
        </ol>
        <p class="field-hint">Players paste it under <strong>Pack link</strong> in Import a pack.</p>

        <label class="field link-field">Check a link before you send it
          <input v-model="link" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://raw.githubusercontent.com/…/manifest.json" aria-describedby="share-link-result" />
        </label>
        <div id="share-link-result" class="link-result" aria-live="polite">
          <template v-if="check.state === 'empty'">
            <p class="field-hint">A link to a file's page on github.com works here too: the Studio gives you its raw link. It checks the link the way the game does before loading it, but can't see what's there: the Studio doesn't go online.</p>
          </template>
          <template v-else-if="check.state === 'refused'">
            <p class="result result-refused"><strong>The game won't load this.</strong> {{ check.reason }}</p>
          </template>
          <template v-else>
            <p v-if="check.rewritten" class="result">That's GitHub's page for the file. Give players its raw link instead: <code class="link-shape">{{ check.url }}</code></p>
            <p v-if="check.pinning !== 'unpinned'" class="result result-good">
              <strong>The game loads this.</strong> It's pinned to {{ check.pinning === 'commit' ? 'a commit' : `the tag “${check.ref}”` }}, so it can't change under a player's saved game. Players will see it comes from {{ check.owner }} on GitHub.
            </p>
            <p v-else-if="check.ref" class="result result-warning">
              <strong>The game loads this, but it can change.</strong> It points to the branch “{{ check.ref }}”, so whatever you push there reaches players, even in the middle of a saved game. Make a release and link to its tag instead.
            </p>
            <p v-else class="result result-warning">
              <strong>The game loads this, but it can change.</strong> A github.io site changes whenever the site does. A raw link pinned to a release tag can't. If the site has its own domain, the game won't follow it there: use the raw link.
            </p>
            <p class="result">
              <strong>Or send players this game link.</strong> It opens <strong>Import a pack</strong> in DDDnD with your link already filled in; players still see who published the pack and confirm.
              <code class="link-shape">{{ check.game_link }}</code>
            </p>
          </template>
        </div>
      </section>
    </div>

    <div class="why" role="note">
      <p><strong>Why only GitHub?</strong> For now the game loads packs from GitHub and nowhere else: <code>raw.githubusercontent.com</code>, or a <code>github.io</code> site. Every site the game loads from can see players' addresses, so it keeps that list short, and on GitHub players can see whose account a pack comes from. A pack hosted anywhere else can still be shared as a file.</p>
    </div>
    <p class="field-hint">
      Running a workshop with it? The <a :href="LINKS.facilitating" target="_blank" rel="noopener noreferrer">facilitator's guide</a> covers before, during and after the session.
    </p>
    <p class="field-hint">
      Want it beside the game's examples? The <a :href="`${LINKS.examplePacks}#adding-a-pack`" target="_blank" rel="noopener noreferrer">DDDnD-packs repository</a> takes packs by pull request. Being there doesn't mean DDDnD endorses a pack.
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { checkShareLink, shareGuide, type DraftPack } from '@/domains/authoring'
import { LINKS } from '@studio/content/links'
import { bringToTop } from '@studio/workspace/field_focus'

/** `version`: the version being exported, which the file name and the tag carry. */
const props = defineProps<{ draft: DraftPack; version: string }>()

const guide = computed(() => ({ ...shareGuide(props.draft, props.version || props.draft.version), version: props.version || props.draft.version }))
const link = ref('')
const check = computed(() => checkShareLink(link.value))

const heading = ref<HTMLElement | null>(null)
/** Bring the section into view and move focus to it ("How to share it"). */
function show() {
  if (!heading.value) return
  // Not scrollIntoView, which would scroll the Studio's header away too
  bringToTop(heading.value)
  heading.value.focus({ preventScroll: true })
}
defineExpose({ show })
</script>

<style scoped>
.share-lead {
  max-width: 44rem;
}

.ways {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(20rem, 1fr));
  align-items: start;
  gap: 1rem;
}

.way {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  padding: 1rem 1.125rem;
  border: 1px solid var(--forge-hairline);
  border-radius: 0.625rem;
  background: var(--forge-ground);
}

.way-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--forge-text-bright);
}

.way-when {
  margin: 0;
  color: var(--forge-text-secondary);
}

.way-steps {
  margin: 0;
  padding-left: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.way p {
  margin: 0;
}

code {
  font-family: var(--forge-font-mono);
  font-size: 0.8125rem;
  color: var(--forge-text-bright);
  overflow-wrap: anywhere;
}

.link-shape {
  display: block;
  margin: 0.375rem 0;
  padding: 0.5rem 0.625rem;
  border-radius: 0.375rem;
  background: var(--forge-panel);
  user-select: all;
}

.link-field {
  margin-top: 0.5rem;
}

.link-result {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.result {
  padding: 0.5rem 0.75rem;
  border-left: 3px solid var(--forge-hairline-strong);
  border-radius: 0.25rem;
  background: var(--forge-panel);
}

.result-good {
  border-left-color: var(--forge-up);
}

.result-warning {
  border-left-color: var(--forge-warning);
}

.result-refused {
  border-left-color: var(--forge-down);
}

.why {
  max-width: 44rem;
  padding: 0.875rem 1rem;
  border-radius: 0.5rem;
  border: 1px solid rgba(108, 199, 187, 0.45);
  background: rgba(108, 199, 187, 0.06);
}

.why p {
  margin: 0;
}

.why strong {
  color: var(--forge-text-bright);
}

h2:focus {
  outline: none;
}

h2:focus-visible {
  box-shadow: var(--forge-focus);
}
</style>
