# DDDnD Product Requirements

Status: **approved by the owner**, 2026-12-19. This is the working PRD for the game, Pack Studio, and community packs; it does not replace their detailed design, architecture, security, or implementation journals. Approval does not mean launch readiness has been demonstrated or resolve the open decisions in §7.

## 1. Product outcome

An independent player can discover, understand, and enjoy DDDnD. A workshop facilitator can adapt a scenario to their own context, check and play it, then give participants a clear route to the same experience. The game and Studio feel like parts of one system even though they remain separate apps.

**Primary audiences:** independent players and workshop facilitators, equally. Authors teaching a new subject are also supported. **Launch scope:** the end-to-end player, author, and workshop journeys across the game, Studio, and packs—not just a successful Studio export. The owner confirmed these choices and approved the PRD on 2026-12-19; the detailed decisions in §7 remain open.

## 2. Current baseline

| Area | What is recorded | What is not yet established |
|---|---|---|
| Game | The war-table game, tutorials, legal hand, Consult, and results are live. See [game design](../GAME_DESIGN.md) and the [gameplay journal](GAMEPLAY_V2.md). | The current end-to-end newcomer and workshop experience has not been revalidated against this PRD. |
| Community packs | The bazaar and pack import are launched; the Gilded Ledger and SRE example packs demonstrate two topics. See the [pack launch](CONTENT_PACKS.md#launch-2026-11-24). | A new facilitator's complete sharing and participant journey still needs observation. |
| Studio | M4.34 records a guided retelling/export/import walk and fixes; [PR #85](https://github.com/mooeypoo/DDDnD/pull/85) is merged. Studio remains pre-launch; production “Play it” is not enabled. See the [Studio launch plan](PACK_STUDIO.md#launch-readiness-plan-2026-12-19). | The original from-scratch M4 acceptance criterion, the new-subject journey, and independent author usability need further evidence. |
| Engineering | Post-merge CI and focused Studio/architecture checks passed; see the [readiness inventory](PRODUCT_READINESS_PLAN.md#readiness-inventory-dependency-and-ci-prs). | These checks do not prove accessibility, user comprehension, production deployment, or the absence of dependency risks. |

## 3. People and journeys

1. **Independent player:** discover the game, understand its objective and choices, start an adventure or tutorial, make decisions, and understand the result.
2. **Workshop facilitator:** create or adapt a scenario, check it, playtest it, release it, and give participants a way to import and play the intended pack.
3. **Participant:** receive the facilitator's pack or link, recognize its source and community status, approve import, and play the intended scenario.
4. **New-subject author:** model a different topic with its own scores, council, decisions, and outcomes without writing game code; check, playtest, and export it.

## 4. Launch requirements

These are **acceptance targets**, not claims that a feature or test has already passed. For each journey, record the build or URL, browser and viewport, steps and outcome, console/CSP errors where applicable, and unresolved findings. Separate an automated walkthrough from observation of a person who did not build the product.

| ID | Requirement and acceptance target | Evidence / status |
|---|---|---|
| P1 | **First play:** a newcomer can identify the objective, select a tutorial or adventure, distinguish playing a legal hand card from Consult, complete a run, and describe the tier and ending. | Needs a current newcomer walkthrough and feedback; see [gameplay journal](GAMEPLAY_V2.md). |
| A1 | **Retelling:** an author can create a pack from scratch, edit the scenario, council, cards and events, understand and correct validation findings, export, and import and play the intended scenario. Explicitly check the original M4 demo-pack criterion; record precisely what was recreated and what was reused. | A guided retelling/file-import walk is recorded in M4.34; the original from-scratch criterion still needs verification. |
| A2 | **New subject:** an author can create a different-topic scenario with its own scores, council, cards and ending, resolve checks, export, and play it in the game. | An agent completed a guided new-subject draft and 10-turn game using an in-memory transfer of the exported blob; [the walk](PACK_STUDIO.md#readiness-walk-a-new-subject-into-the-game-2026-12-19) records what remains unverified. Independent author feedback and owner review remain open. |
| A3 | **Draft and release:** an author can leave and return to a draft without losing saved work, understand validation or export blockers, and distinguish an editable draft from an exported release. Verify bundle and zip export/import as applicable. | The new-subject walk recovered a draft after reload; a [targeted check](PACK_STUDIO.md#readiness-check-validation-recovery-at-largest-text-2026-12-20) recovered from a missing-author blocker, and the [saved-file check](PACK_STUDIO.md#readiness-check-saved-file-handoff-2026-12-20) saved both downloads and reimported the zip. Native file-picker interaction, independent feedback and broader round-trip evidence remain open; [Studio decisions D24–D26](PACK_STUDIO.md#2-decisions-so-far) define version and import behavior. |
| F1 | **Workshop handoff:** a facilitator can explain how to distribute a pack file or supported hosted link. A participant can review the source and license, import it, recognize community content during play, and select the intended scenario. | The [saved-file check](PACK_STUDIO.md#readiness-check-saved-file-handoff-2026-12-20) exercised review, import and one turn using an agent-supplied local file. A real facilitator/participant handoff, native file selection and hosted-link journey remain to be observed; do not assume everyone has the author's local draft. |
| U1 | **Usability and accessibility:** on supported desktop/tablet sizes, the authoring journeys can be completed using a keyboard and the Studio's Largest text setting without clipped essential controls. Check the existing contrast, focus, screen-reader, and reduced-motion requirements in [Studio accessibility](PACK_STUDIO.md#10-accessibility-d16); record tools, coverage and findings. Review the game journey at its supported layouts too. | Targeted checks covered [validation recovery](PACK_STUDIO.md#readiness-check-validation-recovery-at-largest-text-2026-12-20) and [guided transitions](PACK_STUDIO.md#readiness-follow-up-guided-round-transitions-2026-12-20) at 1024×768 with Largest text, not a full accessibility pass. Phone editing is not a Studio launch requirement (D10). |
| T1 | **Playtest handoff:** production “Play it” opens the draft only from the trusted Studio origin, validates it, and does not write normal saves or pack storage. Wrong-origin messages are rejected. The paired production settings change together. | Built; production enablement and post-deploy verification remain open. See [Studio preview boundary](PACK_STUDIO.md#11-the-previews-trust-boundary-d15-d17) and [deployment](PACK_STUDIO.md#12-deploying-the-studio-netlify). |
| R1 | **Release evidence:** run the applicable game, Studio, content and architecture checks on the release candidate, record exact commands/results, and walk the two author paths on production builds with real CSPs. Resolve launch-blocking findings or record an owner-approved disposition before release. | CI passed for the merged M4.34 commit; the combined release candidate and user-facing journeys still need verification. |
| R2 | **Production:** after owner approval, attach the Studio domain and HTTPS, remove both `noindex` settings and enable both sides of “Play it” together. Verify the live journeys, isolated preview, and link preview; record results and any rollback decision. | Not launched. DNS and site settings require owner action; see [Studio deployment](PACK_STUDIO.md#12-deploying-the-studio-netlify). |

Usability findings are not automatically fixed merely because these targets exist: record severity, affected journey, reproduction, and the owner's launch decision. Accessibility and safety are not waived by a successful demo.

## 5. Boundaries and non-goals

- **Play:** deterministic simulation owns gameplay; the UI presents results and actions rather than reimplementing rules. A run depends on validated, versioned content. See [architecture](../ARCHITECTURE.md) and [gameplay v2](GAMEPLAY_V2.md).
- **Authoring:** the pure authoring domain owns draft and content-editing rules. Studio and game share domain code, not each other's UI; storage and other infrastructure live at the edges. See [ADR 0005](adr/0005-pack-studio-as-separate-app.md).
- **Distribution and trust:** packs are declarative, validated at the boundary, and identified by pack key. Pack content must not acquire code, markup, navigation, network, or asset capabilities. See [ADR 0014](adr/0014-pack-keys-everywhere.md) and the [threat model](CONTENT_PACKS_SECURITY.md).
- This launch does **not** assume an account system, backend publishing, arbitrary pack assets, or a full simulated balance lab. M5 and optional later ideas remain in the [original milestone plan](CONTENT_PACKS.md#8-milestones); M4 balance hints are not M5. Do not silently reinterpret M6/M7 ideas as launch commitments.
- A polished example pack completely unrelated to the field is a future showcase idea, not a launch prerequisite or part of the current validation work.

## 6. Proposed delivery slices

These are reviewable chunks, not new replacements for M1–M7. The owner approves scope and sequencing; a slice may produce several focused PRs.

| Slice | Depends on | Completion evidence |
|---|---|---|
| PRD and inventory | Existing journals and owner audience/scope choices | Owner approved the PRD on 2026-12-19; the specific decisions below remain open. |
| Journey and accessibility verification | PRD criteria agreed; production-build test setup | P1, A1–A3, F1 and U1 walkthroughs recorded, with findings prioritized and owner decisions on blockers. |
| Focused fixes | Findings from the walkthroughs | Each agreed change has a bounded PR, appropriate checks, and a journal entry; affected paths are rechecked. |
| M4 release candidate and launch | Agreed blockers resolved; R1 complete; owner approval and domain setup | T1 and R2 verified after deployment; launch status and documentation updated. |
| Subsequent product work | Owner priorities after launch | Agreed game/pack improvements and any later M5–M7 work are scoped separately with their own criteria. |
| Talk and blog preparation | A verified system and shareable evidence | Choose audience and venue, then write the proposal and posts from the evidence; this PRD does not draft the proposal. |

## 7. Decisions still needed

The PRD is approved, but these decisions remain open and must be addressed before the affected launch criteria can be signed off:

1. Which supported browsers, game viewports, and accessibility checks are required for launch, and which observed findings are blockers?
2. What participant and facilitator feedback is sufficient before launch, and what can be collected afterward?
3. Does the original M4 “build the demo pack from scratch” mean recreating the published Gilded Ledger in full or a smaller representative pack? Record the chosen criterion rather than treating the M4.34 guided retelling as proof of either.
4. Which current dependency alerts need action or explicit risk acceptance before launch? The review of #11 and #23 did not assess the separate alerts.

## 8. Evidence for the story

For each meaningful slice, use the existing journal to record the problem, domain boundary and invariant, alternatives and trade-offs, change, exact verification, feedback and open questions; link commits, PRs and ADRs. Preserve failures and corrections as well as successes.

Collect a reproducible end-to-end demonstration, a context map, a dated decision timeline, and shareable before/after examples. Capture agent contributions and human review honestly; do not publish private conversations or attributable feedback without permission. Treat “DDD and AI made development faster or safer” as a hypothesis unless supported by evidence. See the [readiness and story plan](PRODUCT_READINESS_PLAN.md#evidence-and-possible-story-threads).
