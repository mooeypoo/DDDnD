# Setting up Plausible for dddnd.app and Pack Studio

Do this after moriel.tech and the blog are set up ([steps](https://github.com/mooeypoo/moriel.tech/blob/main/docs/plausible-setup.md)). Funnels and event details need the Business plan.

1. In Plausible, press **Add website** and type `dddnd.app`. Skip the part about installing a script: the game already has the code. Don't add `studio.dddnd.app` separately.
2. In Netlify, add `COUNT_VISITS` with the value `on` to the **game's** project (not Studio's, which comes [later](#pack-studio)), and deploy.
3. In Plausible, site settings → **Goals** → **Add goal** → **Custom event**. The event names have to match exactly. The display name is only a label: `Game:` is the game, and `Studio:` is Pack Studio.

   | Event name | Display name |
   |---|---|
   | `Game Started` | `Game: Game Started` |
   | `First Turn Completed` | `Game: First Turn Completed` |
   | `Midpoint Reached` | `Game: Midpoint Reached` |
   | `Game Completed` | `Game: Game Completed` |
   | `Tutorial Started` | `Game: Tutorial Started` |
   | `Tutorial Completed` | `Game: Tutorial Completed` |
   | `Community Game Started` | `Game: Community Game Started` |
   | `Brand Link Visible` | `Game: Brand Link Visible` |
   | `Brand Link Clicked` | `Game: Brand Link Clicked` |

4. Under **Custom properties**, add `scenario`, `start`, `ending`, `place`, `pack` and `tutorial`.
5. Under **Funnels**, add these, and keep the order on **Sequential**. The steps leave out the `Game:` label:

   | Name | Steps | What it helps decide |
   |---|---|---|
   | Game: Where do players stop? | Game Started → First Turn Completed → Midpoint Reached → Game Completed | Losing people at the first turn means it's hard to start. Later means it's too long, or not fun enough |
   | Game: Does the tutorial lead to a game? | Tutorial Started → Tutorial Completed → Game Started | Losing people at the second step means the tutorial is too long or unclear. At the third, they finished it and didn't play that day |
   | Game: Do people find Moriel? | Brand Link Visible → Brand Link Clicked | Whether the link gets noticed, by anybody: in the Dungeon Master window or on the results page, with or without a game |
   | Game: Do players find Moriel? | Game Completed → Brand Link Visible → Brand Link Clicked | Whether the results page does its job |

6. Test it in a private window: play one of the adventures to the end, and follow "Made by Moriel Schottlender". Each step should go up by one, with **one** visitor.

## Pack Studio

Wait for Studio's [launch](PACK_STUDIO.md#12-deploying-the-studio-netlify). It counts into the same property.

1. In Netlify, add `COUNT_VISITS` with the value `on` to **Studio's** project, **before** you merge the launch PR. Studio skips a deploy when nothing in it changed, so a deploy only for the setting may be skipped.
2. In Plausible, add the goals:

   | Type | Path or event name | Display name |
   |---|---|---|
   | Pageview | `/example/*` | `Studio: Example Viewed` |
   | Custom event | `Pack Started` | `Studio: Pack Started` |
   | Custom event | `Pack Exported` | `Studio: Pack Exported` |

3. Under **Custom properties**, add `kind`, `how` and `format`.
4. Save two segments, by Hostname: `Game` is `dddnd.app`, and `Studio` is `studio.dddnd.app`.

**To stop:** delete `COUNT_VISITS` in the project of the game or of Studio, and deploy.
