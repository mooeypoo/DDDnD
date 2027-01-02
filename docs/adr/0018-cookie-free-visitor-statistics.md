# 0018. Visitor statistics without cookies, outside the game

- **Status:** Proposed
- **Date:** 2027-01-01

## Context

We want to know where players stop, and whether they find out who made the game. We don't want cookies, identifiers, or anything that players or pack authors write.

## Decision

- Plausible's official package, off by default, and turned on with a setting in Netlify.
- One module in the UI layer listens to the router and the store's actions. The simulation, persistence and content domains, the store and the screens stay unaware of it.
- Every event and every value is on a fixed list, checked when it's sent. Text from a community pack can't leave the page: a game with one is only counted as `other`, or as one of our own two examples. This keeps the rule that [a pack's worst case is unwanted text](0014-pack-keys-everywhere.md).
- The security policy allows one more address, `https://plausible.io`, for sending only. Scripts still come only from the game itself.
- Fonts are served by the game instead of Google.
- Pack Studio does the same, with its own list of events, and counts into the same property: it's one product, and a person who uses both is one visitor. Only the rules for checking a message are shared, in `src/shared/counting/`.
- A small Playwright check, because cookies and outgoing requests can only be seen in a real browser.

## Trade-offs

- We can't tell if a player came back on another day, or how many games one person finished.
- The security policy allows Plausible even when statistics are off, because `netlify.toml` can't depend on a setting.
- A second test runner in the repo.

## Considered instead

- **Plausible's hosted script.** It needs a third-party script in the security policy, and sends full addresses, including shared results with names in them.
- **Calls inside the store and the screens.** Simpler to follow, but it mixes statistics into the game's flow.

## Affects

[Counting visits](../analytics.md), `netlify.toml`, [ADR 0003](0003-remote-pack-source-allowlist.md) (the allowlist for packs doesn't change).
