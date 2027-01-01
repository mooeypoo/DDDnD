<template>
  <article class="privacy-view">
    <RouterLink class="back-link" to="/">‹ Back to the game</RouterLink>
    <h1>What this game knows about you</h1>
    <p>Very little. There are no accounts, no ads and no cookies.</p>
    <p>
      I'm Moriel Schottlender, and I made DDDnD. If you have a question, or want something deleted,
      <a href="https://moriel.tech/contact">write to me</a>.
    </p>

    <h2>Your game stays with you</h2>
    <p>
      Your browser remembers the game that you're playing, the name you gave your character, your
      settings, whether you finished the tutorial, and the community packs you added. That's how you
      can close the page and continue later. None of it is sent to me. To remove it, clear this
      site's data in your browser. That also deletes your saved game.
    </p>

    <h2>When you share a result</h2>
    <p>
      The link that you share contains your result and your character's name. Anyone who has the link
      can read them, and so can the company that hosts this site. I don't count visits to shared results.
    </p>

    <h2>When you add a community pack</h2>
    <p>
      Packs from a link load from GitHub, so your browser connects to it. See
      <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub's privacy statement</a>.
    </p>

    <h2>Visitor statistics</h2>
    <template v-if="countingEnabled">
      <p>
        I use <a href="https://plausible.io">Plausible</a> to count visits. It works without cookies.
        It shows me which pages of the game were opened and for how long, how far down people scrolled,
        whether they came from a well-known site like a search engine, and the approximate location,
        browser and type of device.
      </p>
      <p>
        I also count a few things in the game: starting one of the built-in scenarios, finishing the
        first turn, reaching the middle, which ending came up, and seeing or following a link to my
        website. I don't send your character's name or your moves. Games with community packs,
        tutorials, and this page aren't counted.
      </p>
      <p>
        To tell visitors apart within one day, Plausible processes IP addresses and browser
        information. It says that it doesn't store raw IP addresses. See
        <a href="https://plausible.io/data-policy">Plausible's data policy</a>.
      </p>
    </template>
    <p v-else>I don't count visits right now.</p>

    <h2>Who else is involved</h2>
    <p>
      Netlify hosts the game. To send it to you, it handles your IP address and browser information,
      and it keeps logs. See <a href="https://www.netlify.com/privacy/">Netlify's privacy policy</a>.
    </p>

    <h2>Your choices</h2>
    <p>
      Depending on where you live, you may have a right to see, correct or delete information about
      you, to object to how it's used, or to complain to a privacy regulator. To ask me about any of
      it, <a href="https://moriel.tech/contact">write to me</a>.
    </p>
  </article>
</template>

<script setup lang="ts">
import { countingEnabled } from '@/ui/analytics/enabled'

/**
 * What the game does with information about players. The part about statistics
 * follows the build, so it always matches what really happens.
 */
</script>

<style scoped>
.privacy-view {
  max-width: 42rem;
  margin: 0 auto;
  padding: var(--space-3xl) var(--space-xl);
  font-size: var(--text-base);
  line-height: 1.7;
}

h1,
h2 {
  font-family: var(--font-heading);
  color: var(--dng-title-gold);
  line-height: 1.25;
}

h1 {
  margin: var(--space-xl) 0 var(--space-lg);
  font-size: var(--text-3xl);
}

h2 {
  margin: var(--space-2xl) 0 var(--space-sm);
  font-size: var(--text-xl);
}

p {
  margin: 0 0 var(--space-md);
}

a {
  color: var(--dng-title-gold);
  text-decoration: underline;
}
</style>
