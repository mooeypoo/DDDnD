# Counting visits

The game and Pack Studio can count visits with [Plausible](https://plausible.io), without cookies. **It's off until Moriel turns it on.** What we want to learn is in [Brand journeys](https://github.com/mooeypoo/moriel.tech/blob/main/docs/brand-journeys.md), how to turn it on is in [Setting up Plausible](plausible-setup.md), and why it's built this way is in [ADR 0018](adr/0018-cookie-free-visitor-statistics.md).

## The switch

They're two Netlify projects, and each has its own switch. With `COUNT_VISITS` set to `on`, the live site counts visits. Without it nothing is counted, and Plausible's code isn't even in the build. Previews, local copies and a pack opened from Pack Studio never count. A change needs a new deploy, and the Privacy page follows it by itself.

They share one property in Plausible, `dddnd.app`, so a person who uses both on one day is one visitor. To see one of them, filter by Hostname: both start pages are `/`.

## What the game sends

One message for each of these pages: `/`, `/play`, `/community`, `/game` and `/end`. Messages about how long it stayed open and how far down it was scrolled. And these events, which can only have the listed values:

| Event | Means | Details |
|---|---|---|
| `Game Started` | Started one of the game's own scenarios | `scenario`. `start`: new, again |
| `First Turn Completed` | Finished turn 1 | `scenario` |
| `Midpoint Reached` | Finished half of the scenario's turns, rounded up. Scenarios have 9 to 12 | `scenario` |
| `Game Completed` | Got to an ending | `scenario`, `ending` |
| `Tutorial Started` | Started one of the game's own tutorials | `tutorial`: tutorial_basics, tutorial_systems_under_pressure |
| `Tutorial Completed` | Finished its last turn | `tutorial` |
| `Community Game Started` | Started a game from a community pack | `pack`: gilded_ledger, sre_on_call (our own examples, loaded from GitHub), other |
| `Brand Link Visible` | A link to moriel.tech was on screen for a full second | `place`: results (the card at the end of a game), footer, dungeon_master |
| `Brand Link Clicked` | Followed it | `place`: results (the card at the end of a game), footer, dungeon_master |

`again` means another game since the page was opened. It's kept in memory, so it's forgotten on a reload, and a returning player counts as `new`. Searching the Archives uses up a turn, so it counts as one.

Plausible counts people and not games. Someone who plays twice in a day can do a step in either game, so don't read a funnel as "how many games were finished".

## What Studio sends

One message for each of these pages, without the `#` that's in the real address: `/`, `/packs`, `/new`, `/guided`, `/draft`, and `/example/…` for the two examples. The same messages about time and scrolling. And these events:

| Event | Means | Details |
|---|---|---|
| `Pack Started` | Made a new pack, or imported one | `kind`: retelling, new_topic. `how`: guided, scenario, scratch, example, import |
| `Pack Exported` | Downloaded a pack | `format`: pack_file, zip |

A pack can take days, and Plausible can't recognize somebody on another day. So compare how many people started and exported in a month, and don't expect a funnel to show it.

"Play it" isn't counted, because it's off on the live Studio until the launch. Add it then, if the answer would change something.

## What's never sent

- The character's name, the class, cards, scores, the seed, or the saved game.
- **Anything that an author writes in Studio**, a pack's name, or which draft is open.
- **Which community pack somebody plays**, unless it's one of our two examples. For any other pack we only send `other`, when a game starts: never its name, its address, its page, or how the game went. A community pack's tutorials aren't counted.
- Shared results. Their address has the player's name in it.
- Anything after `?` or `#`, and the exact page that a visitor came from. Sites that aren't in the list in `events.ts` show as "Direct".

## Where it is

The game's is in `src/ui/analytics/`, Studio's in `studio/src/analytics/`, and what they share in `src/shared/counting/`. `events.ts` has every event and allowed value. `client.ts` listens to the router and to the game store's actions from the outside, so the store, the screens and the simulation don't know about it. Studio's listens to the address, and to `studio/src/state/moments.ts`. `main.ts` starts it.

After adding a scenario, a tutorial or an ending, add it to `events.ts`. A test fails until you do. To add an event, also describe it here and on the Privacy page, and add a goal in Plausible.

## Checks

- `npm test`: `tests/ui/analytics_events.test.ts` checks the lists and the steps of a game, and `tests/studio/analytics_events.test.ts` checks Studio's.
- `npm run test:browser`: plays a whole game and exports a pack in a real browser, with the security policies from both `netlify.toml` files and without the internet. It checks that only listed things are sent, that the character's name and what an author writes never are, that saved games still work, that no request goes to another site, and that no page tries to use a cookie.

Neither can see Netlify. After a release, do [the live check](https://github.com/mooeypoo/moriel.tech/blob/main/docs/brand-journeys.md#check-the-live-sites).

## Not covered

The docs site doesn't count visits. It still needs its own look at privacy: it loads its fonts from Google.
