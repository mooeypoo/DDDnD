<template>
  <main id="main" class="privacy-view" tabindex="-1">
    <a href="#/" class="back">‹ Welcome</a>
    <h1>What the Studio knows about you</h1>
    <p>Very little. There are no accounts, no ads and no cookies.</p>
    <p>
      I'm Moriel Schottlender, and I made DDDnD and its Pack Studio. If you have a question,
      <a href="https://moriel.tech/contact">write to me</a>.
    </p>

    <h2>Your packs stay with you</h2>
    <p>
      Your browser remembers your packs and your text size. That's how you can close the page and
      continue later. Nothing that you write is sent to me, and a pack that you import is only read in
      your browser. To remove it all, clear this site's data in your browser. That also deletes your
      packs, so export the ones you want to keep.
    </p>
    <p>An exported pack contains what you wrote, and the name of its author if you filled it in. You decide who gets it.</p>

    <h2>Visitor statistics</h2>
    <template v-if="countingEnabled">
      <p>
        I use <a href="https://plausible.io">Plausible</a> to count visits. It works without cookies.
        It shows me which pages of the Studio were opened and for how long, how far down people scrolled,
        whether they came from a well-known site like a search engine, and the approximate location,
        browser and type of device.
      </p>
      <p>
        I also count starting a pack and exporting one: whether it's about domain-driven design or
        another subject, how it was started, and the type of file. I don't send its name or anything
        in it. This page isn't counted.
      </p>
      <p>
        The statistics are totals, together with the game's. I can't find one person's visits in them.
        To tell visitors apart within one day, Plausible processes IP addresses and browser information.
        It says that it doesn't store raw IP addresses. See
        <a href="https://plausible.io/data-policy">Plausible's data policy</a>.
      </p>
    </template>
    <p v-else>I don't count visits right now.</p>

    <h2>Who else is involved</h2>
    <p>
      Netlify hosts the Studio. To send it to you, it handles your IP address and browser information,
      and it keeps logs. See <a href="https://www.netlify.com/privacy/">Netlify's privacy policy</a>.
    </p>
  </main>
</template>

<script setup lang="ts">
/** The part about statistics follows the build, so it always matches what really happens (docs/analytics.md). */
import { countingEnabled } from '@/shared/counting/enabled'
</script>

<style scoped>
.privacy-view {
  width: 100%;
  max-width: 42rem;
  margin: 0 auto;
  padding: 2.5rem 1.5rem;
  line-height: 1.7;
}

.privacy-view:focus {
  outline: none;
}

h1 {
  margin: 1.25rem 0 1rem;
  font-size: 2.25rem;
  color: var(--forge-gold);
}

h2 {
  margin: 2rem 0 0.5rem;
  font-size: 1.25rem;
}

p {
  margin: 0 0 1rem;
}
</style>
