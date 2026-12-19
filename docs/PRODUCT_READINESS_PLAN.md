# Unified Product Readiness and Story Plan

Status: planning, 2026-12-19. The [unified PRD](PRODUCT_REQUIREMENTS.md) is a draft for owner review; this remains the plan for readiness and supporting evidence, not a talk proposal.

## Goal

Make the game, Pack Studio, and community packs a coherent, usable system for players, authors, and workshop facilitators. Document how it was built as work happens, so that a later talk proposal and blog posts can draw on verified decisions, demonstrations, and outcomes rather than reconstruction from memory.

Studio launch readiness comes first. The [Studio launch plan](PACK_STUDIO.md#launch-readiness-plan-2026-12-19) owns its detailed checks; this plan does not authorize deployment or replace that handoff.

## Unified PRD: planned contents

The [cross-product PRD draft](PRODUCT_REQUIREMENTS.md) links to existing specifications and journals rather than copying their detailed rules. Review the player, Studio, and pack experiences with the owner before treating its requirements as agreed. It should define:

- **People and journeys:** a newcomer learning and playing the game; an author creating, checking, playtesting, and releasing a pack; and a facilitator sharing it with workshop participants.
- **Product outcome and scope:** what makes the end-to-end system ready, what is required for launch, and what is explicitly later. Separate existing behavior, gaps, and proposals.
- **UX and accessibility:** onboarding, comprehensibility, keyboard and text-size needs, supported devices, error recovery, and continuity between the two apps and the bazaar. Specify how each requirement will be checked.
- **Domain guardrails:** bounded contexts, shared domain contracts, deterministic gameplay, validated untrusted content, pack identity and versioning, and the separation between the two apps' UIs. Link each material decision to its canonical architecture, security, or ADR source.
- **Milestones and acceptance:** independently reviewable slices with dependencies, acceptance criteria, verification, ownership or decisions needed, and status. Reconcile these with the existing M4–M7 plan rather than silently renumbering it.
- **Evidence and open questions:** user observations, accessibility and end-to-end checks, technical verification, risks, and outstanding product choices. Label targets as proposed until agreed; do not infer user outcomes from automated tests.

## Sequence

1. **Inventory and agree:** review existing design, journals, implementation, and launch gaps; agree on audiences, scope, and what “ready” means. Produce the unified PRD with traceable criteria.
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
