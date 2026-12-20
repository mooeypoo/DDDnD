# Unified Product Readiness and Story Plan

Status: in progress, 2026-12-19. The owner approved the [unified PRD](PRODUCT_REQUIREMENTS.md); its open launch decisions and verification remain. This is the readiness and evidence plan, not a talk proposal.

## Goal

Make the game, Pack Studio, and community packs a coherent, usable system for players, authors, and workshop facilitators. Document how it was built as work happens, so that a later talk proposal and blog posts can draw on verified decisions, demonstrations, and outcomes rather than reconstruction from memory.

Studio launch readiness comes first. The [Studio launch plan](PACK_STUDIO.md#launch-readiness-plan-2026-12-19) owns its detailed checks; this plan does not authorize deployment or replace that handoff.

## Unified PRD

The [cross-product PRD](PRODUCT_REQUIREMENTS.md) links to existing specifications and journals rather than copying their detailed rules. The owner approved it on 2026-12-19; approval is not evidence that the experiences have passed their checks or that the remaining launch decisions are settled. It defines:

- **People and journeys:** a newcomer learning and playing the game; an author creating, checking, playtesting, and releasing a pack; and a facilitator sharing it with workshop participants.
- **Product outcome and scope:** what makes the end-to-end system ready, what is required for launch, and what is explicitly later. Separate existing behavior, gaps, and proposals.
- **UX and accessibility:** onboarding, comprehensibility, keyboard and text-size needs, supported devices, error recovery, and continuity between the two apps and the bazaar. Specify how each requirement will be checked.
- **Domain guardrails:** bounded contexts, shared domain contracts, deterministic gameplay, validated untrusted content, pack identity and versioning, and the separation between the two apps' UIs. Link each material decision to its canonical architecture, security, or ADR source.
- **Milestones and acceptance:** independently reviewable slices with dependencies, acceptance criteria, verification, ownership or decisions needed, and status. Reconcile these with the existing M4–M7 plan rather than silently renumbering it.
- **Evidence and open questions:** user observations, accessibility and end-to-end checks, technical verification, risks, and outstanding product choices. Label targets as proposed until agreed; do not infer user outcomes from automated tests.

## Sequence

1. **Inventory and agree:** review existing design, journals, implementation, and launch gaps; agree on audiences and scope. The owner approved the PRD with traceable criteria; specific launch decisions remain open.
2. **Implement and verify:** prioritize Studio launch, then address agreed game, pack, and cross-product UX gaps in small slices. Keep [Studio's launch plan](PACK_STUDIO.md#launch-readiness-plan-2026-12-19), the PRD, and the relevant feature journal current.
3. **Gather proof as we go:** record decisions and alternatives, before/after behavior, verification and failures, feedback with appropriate permission, and links to commits, PRs, tests, and ADRs. Keep examples reproducible and distinguish direct evidence from interpretation.
4. **Prepare the story after readiness:** once the agreed system and demonstrations are implemented and verified, choose a talk audience and venue, develop the proposal, and shape blog posts from the evidence. Do not write the final proposal or claim that DDD or AI improved speed or safety without supporting observations.

## Readiness inventory: dependency and CI PRs

Review open dependency and CI work before launch; distinguish an obsolete proposed change from an independent review of current dependencies.

| PR | Assessment on 2026-12-19 | Next action |
|---|---|---|
| [#23: Dependabot Vite 6.4.2](https://github.com/mooeypoo/DDDnD/pull/23) | Proposed `vite: ^6.4.2` from an older Vite 5 setup; remote main already declares `^6.4.3` and its lockfile resolves 6.4.3. The PR conflicted with main. | Closed as superseded with owner approval. Do not infer that all dependency updates or security concerns have been reviewed. |
| [#11: CI npm peer-dependency fix](https://github.com/mooeypoo/DDDnD/pull/11) | Proposed Vite 6.4.2 and a regenerated lockfile for an earlier Vite 8 / Storybook 8 conflict on [#10](https://github.com/mooeypoo/DDDnD/pull/10), which is closed. Main now uses Vite 6.4.3 and Storybook 10.6.0; the PR conflicted with main. | Closed as superseded with owner approval. Investigate any new CI failure separately against its own logs and dependency graph. |

**Verification:** after [#85](https://github.com/mooeypoo/DDDnD/pull/85) merged, [main's CI run](https://github.com/mooeypoo/DDDnD/actions/runs/50524903556) passed on Node 24, including `npm ci`, type checking, tests, the Studio build and content checks. This establishes that those checks passed for that commit, not that every dependency is current or that production Studio launch is complete.

After merging remote main and the local documentation, `npm test -- --run tests/architecture/studio_boundaries.test.ts tests/architecture/game_studio_sync.test.ts tests/architecture/link_previews.test.ts tests/studio/aftershock_editor.test.ts tests/authoring/draft_pack.test.ts tests/authoring/draft_reading.test.ts tests/studio/editor_actions.test.ts` passed: 7 files, 54 tests. The local runtime was Node 22.22.3, not the project's required Node 24; this focused check does not replace CI or the launch walkthrough.

## Evidence and possible story threads

Maintain a dated trail in the existing journals; link the relevant entries from the future PRD. For each candidate story, capture the problem, context and constraint, decision and alternatives, implementation, trade-offs, verification, and what remains uncertain. Record agent involvement and human review honestly; do not publish private conversations or attributable feedback without permission.

- **Game:** the legal hand and the separation of rules from presentation, and what playtesting revealed ([gameplay journal](GAMEPLAY_V2.md)).
- **Packs:** the untrusted-content boundary, pack identity, and generalizing the engine for a second domain ([pack journal](CONTENT_PACKS.md), [ADRs](adr/README.md)).
- **Studio:** shared domain code, distinct app boundaries, author journeys, and the release invariant ([Studio journal](PACK_STUDIO.md)).
- **AI-assisted work:** examples where explicit boundaries, tests, reviews, or human feedback guided a change or caught a mistake. Treat “faster” and “safer” as questions to substantiate, not established metrics.

Potential artifacts include a reproducible game-to-Studio-to-pack demo, an architecture/context-map diagram, decision timelines, and anonymized before/after examples. Capture only what can be shared and verified.

## Journal: establishing the readiness baseline (2026-12-19)

**The question.** The owner wants a playable game and usable Studio, with enough evidence to later explain how DDD boundaries and AI-assisted development shaped the work. The immediate need was to distinguish a deployed feature from a readiness claim and to preserve the decisions while they are still fresh.

**What we did.** We reviewed the architecture and feature journals against the repository and renamed the agent entry point so agents can discover it. The docs now make the play, authoring, and distribution/trust boundaries explicit, including the shared domain kernel and the separate app UIs. Stale pack and Studio status summaries were corrected without rewriting their historical logs. The owner prioritized Studio launch, then chose equal priority for independent players and facilitators and an end-to-end game–Studio–pack launch scope.

**Decisions and evidence.** Community packs had already launched; Studio's M4.34 guided retelling/export/import walk and its limits are recorded in [the Studio journal](PACK_STUDIO.md#m434-ready-to-launch-2026-12-18). The post-merge CI run and focused boundary tests are recorded above. The review found that #11 and #23 proposed older dependency changes already superseded on main; both were closed with owner approval, without treating that as a dependency-security audit.

**The product artifact.** The PRD in [#86](https://github.com/mooeypoo/DDDnD/pull/86) turns the goals into named journeys, acceptance targets, bounded delivery slices, and evidence to collect. The owner approved the PRD on 2026-12-19. Browser/accessibility scope, the amount of user feedback, the exact from-scratch M4 criterion, and dependency-alert dispositions are still open; PRD approval is not a launch or deployment approval.

**For a future talk or post.** A useful candidate thread is the shift from “the architecture has boundaries” to “name the product journey and collect evidence at the boundaries.” The journals, ADRs, PRs and checks provide traceable examples. They do not, on their own, establish that agents or DDD made the project faster or safer; gather comparisons and human observations before making that claim.

**Next.** Verify the journeys and accessibility on supported production builds; record exact observations, limitations and failures, then scope fixes into separate PRs. Ask the owner to resolve the outstanding decisions before signing off the affected launch criteria.

### Initial browser smoke check

On the PRD branch based on #85, both `PATH=/home/moriel/.nvm/versions/node/v24.22.1/bin:$PATH npm run build` and `PATH=/home/moriel/.nvm/versions/node/v24.22.1/bin:$PATH npm run studio:build` passed on Node 24.22.1, with dependency annotation and chunk-size warnings. The two production builds were served using `scripts/dev/serve-with-csp.mjs` and each responded HTTP 200.

In the integrated Electron/Chrome 150 browser at 615×808, the game opened the lobby, started The Merger of Minor Chaos and played one card; the next turn and theater appeared. In the Studio, a DDD retelling started from scratch, showed “Saved in this browser,” and reopened after reload. The temporary draft was then deleted.

**Finding and follow-up:** the empty draft's balance panel simultaneously said “No cards in the deck yet,” “No events that can happen yet,” and “Nothing worth a look: your deck is close to the game's numbers.” [#87](https://github.com/mooeypoo/DDDnD/pull/87) corrected that claim and added a regression test; see the [Studio journal](PACK_STUDIO.md#readiness-follow-up-empty-deck-balance-wording-2026-12-19). This was not a balance audit.

**Limits:** 615×808 is not the Studio's supported editing target. This was an agent-driven smoke check, not a newcomer study, full playthrough, export/import, screen-reader/keyboard audit, or verification of production “Play it.” Console errors and CSP violations were not instrumented for this walk, so no claim is made about their absence. The acceptance targets remain open.

### New-subject journey

The subsequent [guided new-subject walk](PACK_STUDIO.md#readiness-walk-a-new-subject-into-the-game-2026-12-19) reached a 10-turn game and an authored ending. It used an in-memory transfer of the Studio export, not an OS-saved file, and does not replace independent feedback or the remaining accessibility and release checks. It also identified game wording that assumes an architectural topic for separate review.

The completion and ending wording was corrected in [#90](https://github.com/mooeypoo/DDDnD/pull/90), without changing gameplay. A later [saved-file handoff check](PACK_STUDIO.md#readiness-check-saved-file-handoff-2026-12-20) used an isolated browser to save a bundle and zip, reopen the zip in Studio, and import and play one turn from the bundle in the game. It did not involve independent people, a native file-picker interaction or a hosted link; those remain open.

### Validation and accessibility follow-up

A [targeted Studio check](PACK_STUDIO.md#readiness-check-validation-recovery-at-largest-text-2026-12-20) verified that a missing author blocks export, “Go to it” focuses the author field, and fixing it enables download. It also exercised selected keyboard actions at Largest text; it was not a full keyboard or accessibility pass. Existing example packs remain the product examples; a wholly unrelated showcase pack is a later idea, not a readiness prerequisite.
