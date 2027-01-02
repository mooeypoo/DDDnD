# AGENTS.md

This document is the entry point for routing and operational rules for all human and AI work in this repository.

Use this file to decide what to read first, what boundaries apply, and which canonical docs control each task.

---

# Required Reading Structure

## Required for all work (read first)

1. [AGENTS.md](AGENTS.md)
2. [ARCHITECTURE.md](ARCHITECTURE.md)
3. [GAME_DESIGN.md](GAME_DESIGN.md)
4. [CONTENT_SCHEMA.md](CONTENT_SCHEMA.md)
5. [CONTENT_VERSIONING.md](CONTENT_VERSIONING.md)

These are the base architecture and behavior documents. If guidance conflicts, architecture boundaries and determinism requirements take priority.

## Task-based additional reading

Read these on top of the base set when applicable.

### UI / presentation work

- [docs/SCENE_VISUAL_DIRECTION.md](docs/SCENE_VISUAL_DIRECTION.md) — canonical visual direction for scene composition and stakeholder avatarRole art direction
- [docs/PRESENTATION_ASSET_PLAN.md](docs/PRESENTATION_ASSET_PLAN.md)
- [docs/CODING_AGENT_IMPLEMENTATION_CONSTRAINTS.md](docs/CODING_AGENT_IMPLEMENTATION_CONSTRAINTS.md)
- [docs/QUEST_SELECTION_IMPLEMENTATION.md](docs/QUEST_SELECTION_IMPLEMENTATION.md)

### Asset / artwork work (hybrid raster + SVG)

- [docs/PRESENTATION_ASSET_PLAN.md](docs/PRESENTATION_ASSET_PLAN.md) — canonical strategy for raster scene/avatar assets and SVG chrome split
- [docs/SCENE_VISUAL_DIRECTION.md](docs/SCENE_VISUAL_DIRECTION.md) — canonical scene/avatar art direction and anti-goals
- [docs/CODING_AGENT_IMPLEMENTATION_CONSTRAINTS.md](docs/CODING_AGENT_IMPLEMENTATION_CONSTRAINTS.md)

### Storybook / UI prototyping work

- [docs/STORYBOOK.md](docs/STORYBOOK.md)
- [docs/SCENE_VISUAL_DIRECTION.md](docs/SCENE_VISUAL_DIRECTION.md) (if story visual direction, scene composition, or `avatarRole` presentation is touched)
- [docs/PRESENTATION_ASSET_PLAN.md](docs/PRESENTATION_ASSET_PLAN.md) (if visuals/artwork are touched)
- [docs/CODING_AGENT_IMPLEMENTATION_CONSTRAINTS.md](docs/CODING_AGENT_IMPLEMENTATION_CONSTRAINTS.md)

### Content / schema work

- [CONTENT_SCHEMA.md](CONTENT_SCHEMA.md)
- [CONTENT_VERSIONING.md](CONTENT_VERSIONING.md)
- [ARCHITECTURE.md](ARCHITECTURE.md) (content validation boundary)

### Community content packs / Pack Studio

- [docs/CONTENT_PACKS.md](docs/CONTENT_PACKS.md) — canonical journal, plan, and milestones for loading community packs and for Pack Studio
- [docs/PACK_STUDIO.md](docs/PACK_STUDIO.md) — Studio product design, decisions, implementation journal, and launch handoff
- [docs/CONTENT_PACKS_SECURITY.md](docs/CONTENT_PACKS_SECURITY.md) — threat model and required controls for untrusted packs
- [docs/adr/](docs/adr/README.md) — architecture decision records and their statuses

### Gameplay v2 / play overhaul

- [docs/GAMEPLAY_V2.md](docs/GAMEPLAY_V2.md) — canonical plan, play model, domain boundaries, test policy, and slice sequence for the war-table overhaul. Read this before changing hand, consult, deal, or the play shell.

### Privacy and visitor statistics

- [docs/analytics.md](docs/analytics.md) — what may be counted and what never is. Read it before adding a scenario or an ending, a page, browser storage, or anything that talks to another site. The Privacy pages (`src/ui/views/privacy_view.vue` and `studio/src/views/privacy_view.vue`) have to stay true.

### Cross-product planning and writing

- [docs/PRODUCT_READINESS_PLAN.md](docs/PRODUCT_READINESS_PLAN.md) — unified PRD and readiness plan, and evidence to collect before preparing talks or blog posts
- [docs/PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md) — cross-product product requirements and launch acceptance targets

---

# Non-Negotiable Architecture Rules

## Model boundaries, not just folders

Play, pack authoring, and pack distribution and trust have distinct models and language; see the context map in [docs/CONTENT_PACKS.md](docs/CONTENT_PACKS.md#42-bounded-contexts). Identify the owning context and invariant before changing behavior. Put rules in that domain, expose explicit contracts, and keep app-specific orchestration and infrastructure at the edges. Reuse shared domain code rather than duplicating rules in either UI.

The domains are not mutually isolated: for example, simulation consumes content models, and reporting and persistence consume simulation records. Preserve those intentional dependencies rather than coupling a domain to a UI or a second app.

## Studio is a separate app

The game and Studio share domain code, not UI components: the Studio must not import the game's UI or app layer, and the game must not import the Studio. The pure `src/domains/authoring` domain owns draft and content-editing rules; Studio screens call it. Browser storage, zip handling, and other infrastructure belong in app adapters. See [ADR 0005](docs/adr/0005-pack-studio-as-separate-app.md) and [docs/PACK_STUDIO.md](docs/PACK_STUDIO.md#how-the-code-is-laid-out-and-the-rule-to-keep).

## Simulation must be UI-agnostic

The simulation domain must not import Vue, Pinia, browser APIs, localStorage, or DOM APIs.

Simulation depends on validated content (`scenario_bundle`), `game_state`, and pure deterministic rule logic.

## UI must not implement gameplay rules

UI code may call the engine and present results.

UI code must not implement action resolution, event selection, stakeholder rule logic, or outcome classification logic.

## A pack's worst case is unwanted text (primary rule)

Community pack data must never reach code execution, markup, navigation, network requests, or asset loading, whoever published it: a hijacked repository or a pack pretending to be another included ([ADR 0014](docs/adr/0014-pack-keys-everywhere.md)). Any change that lets pack data do more than show text is a security bug. Inside the game, packs are identified only by their pack key (`dddnd:base`, `github:<owner>/<repo>/<folder>`, `file:sha256:…`), never by manifest id; scenarios are addressed as (pack key, id, version).

## Content is rendered as text, never as markup

Content can come from community packs (see [docs/CONTENT_PACKS.md](docs/CONTENT_PACKS.md)). Render it with Vue interpolation only. Do not use `v-html`, `innerHTML`, or other markup sinks for anything derived from content. `tests/ui/no_markup_injection.test.ts` enforces this; its allow-list is for first-party constants only. The production Content Security Policy in `netlify.toml` blocks inline and evaluated scripts, so do not add any.

## Presentation model boundaries are UI-only

Scene selection, avatar role assignment, and presentation concepts are UI-layer concerns only.

They must not leak into simulation/domain logic, content validation logic, or persistence behavior.

Stakeholders remain domain/content entities from JSON; presentation assignment is view-model logic.

## Persistence and reporting are non-authoritative for gameplay

Persistence serializes/deserializes and reporting summarizes outputs.

Neither may change simulation behavior.

---

# Terminology Guidance (Required)

For new work, use:

- `playerClass` for player-selected class at scenario start
- `endingType` for end-of-run outcome classification in presentation/context where this naming applies
- `avatarRole` for UI-only fantasy visual role assigned to stakeholders

Do not use `archetype` generically in new work.

Legacy references may remain where already established, but do not expand that terminology in new implementation.

---

# Asset Format Rules

Asset work must follow [docs/PRESENTATION_ASSET_PLAN.md](docs/PRESENTATION_ASSET_PLAN.md).

Hybrid strategy for new presentation work:

- Use PNG/WebP for illustrative scene backdrops and stakeholder `avatarRole` character/state art.
- Use SVG for UI surfaces, frames, icons, badges, reusable ornaments, and simple effect markers.
- Choose format by purpose: raster for atmosphere/composition-heavy illustration, SVG for reusable interface/chrome structure.

Required practices:

- Keep asset metadata and references in UI-owned presentation layers.
- Centralize asset references through existing UI mapping/config patterns instead of ad hoc per-component paths.
- Remove or consolidate obsolete assets when safe and when no active references remain.
- Keep simulation/domain/content files free of presentation asset paths.

---

# Content and Versioning Rules

Content JSON must stay human-readable, snake_case, and versioned per [CONTENT_SCHEMA.md](CONTENT_SCHEMA.md) and [CONTENT_VERSIONING.md](CONTENT_VERSIONING.md).

When a change affects gameplay behavior, create a new content version instead of mutating prior released behavior.

Raw JSON is untrusted until validated; simulation must operate on validated typed objects only. Every `score_id` reachable from a scenario (cards, events, delayed effects, reaction rules, requirements, failure conditions) must appear in that scenario’s `score_refs`.

---

# Testing and Change Discipline

- Preserve determinism: same seed + same scenario bundle + same action sequence => same run result.
- Do not change tests only to force passing status.
- If test expectations change, document what changed and which architectural/game rule justifies it.
- Avoid unrelated refactors while addressing a task.

---

# Working Style Expectations

- Read required docs before edits.
- Work in one domain boundary at a time.
- Prefer clarity over clever abstraction.
- Record meaningful feature slices in their existing journal: user-visible behavior, domain boundaries and invariants, decisions and trade-offs, verification (commands and results), and remaining questions. Distinguish observed evidence from hypotheses, especially for talk and blog material.
- Record architectural decisions in a new ADR when warranted; do not rewrite accepted decisions. Keep current status and handoff sections current without erasing historical entries.
- Keep this file concise; add detail to canonical docs rather than duplicating rules here.

---

# Final Principle

Clarity and boundary integrity are more important than convenience.