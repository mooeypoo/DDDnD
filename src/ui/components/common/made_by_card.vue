<template>
  <section class="made-by" aria-labelledby="made-by-title">
    <div>
      <h3 id="made-by-title" class="made-by-title">I'm Moriel Schottlender, and I made this game</h3>
      <p class="made-by-text">I care about human-centered development. I give talks and make other games, tools and experiments.</p>
    </div>
    <!-- No noreferrer: moriel.tech may know that a visit came from the game. -->
    <a class="made-by-link" href="https://moriel.tech" target="_blank" rel="noopener">
      See what else I make&nbsp;<span aria-hidden="true">↗</span><span class="visually-hidden"> (opens in a new tab)</span>
    </a>
  </section>
</template>

<style scoped>
.made-by {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-lg) var(--space-xl);
  padding: var(--space-2xl);
  background: var(--dng-panel-surface);
  border: 2px solid var(--dng-title-gold);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-md);
}

.made-by > div {
  flex: 1 1 20rem;
}

.made-by-title {
  margin: 0 0 var(--space-sm);
  font-size: var(--text-2xl);
  font-weight: var(--font-bold);
  color: var(--dng-title-gold);
}

.made-by-text {
  margin: 0;
  font-size: var(--text-lg);
  color: var(--text-primary);
}

.made-by-link {
  position: relative;
  padding: var(--space-md) var(--space-xl);
  border-radius: var(--radius-lg);
  background: var(--dng-title-gold);
  color: #14100a;
  font-size: var(--text-lg);
  font-weight: var(--font-bold);
  text-align: center;
  text-decoration: none;
}

.made-by-link:hover {
  filter: brightness(1.12);
}

.made-by-link:focus-visible {
  outline: 3px solid var(--text-primary);
  outline-offset: 3px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Phones: the longest word has to fit */
@media (max-width: 480px) {
  .made-by-link {
    padding-inline: var(--space-md);
  }

  .made-by {
    padding-inline: var(--space-lg);
  }

  .made-by > div {
    flex-basis: 100%;
    min-width: 0;
  }

  .made-by-title {
    font-size: var(--text-xl);
  }
}

@media (max-width: 360px) {
  .made-by-title {
    font-size: var(--text-lg);
  }
}
</style>
