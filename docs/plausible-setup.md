# Setting up Plausible for dddnd.app

Do this after moriel.tech and the blog are set up ([steps](https://github.com/mooeypoo/moriel.tech/blob/main/docs/plausible-setup.md)). Funnels and event details need the Business plan.

1. In Plausible, press **Add website** and type `dddnd.app`. Skip the part about installing a script: the game already has the code.
2. In Netlify, add `COUNT_VISITS` with the value `on` to the **game's** project (not Studio's), and deploy.
3. In Plausible, site settings → **Goals** → **Add goal** → **Custom event**, with these exact names: `Game Started`, `First Turn Completed`, `Midpoint Reached`, `Game Completed`, `Brand Link Visible`, `Brand Link Clicked`.
4. Under **Custom properties**, add `scenario`, `start`, `ending` and `place`.
5. Under **Funnels**, add these, and keep the order on **Sequential**:

   | Name | Steps | What it helps decide |
   |---|---|---|
   | Where do players stop? | Game Started → First Turn Completed → Midpoint Reached → Game Completed | Losing people at the first turn means it's hard to start. Later means it's too long, or not fun enough |
   | Do players find Moriel? | Game Completed → Brand Link Visible → Brand Link Clicked | Whether the results page does its job |

6. Test it in a private window: play one of the adventures to the end, and follow "Made by Moriel Schottlender". Each step should go up by one, with **one** visitor.

**To stop:** delete `COUNT_VISITS` and deploy.
