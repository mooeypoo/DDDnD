# ARCHITECTURE.md

This document describes the technical architecture of the DDDnD game.

The game simulates the evolution of a software system as architectural decisions are made over multiple turns.

For work-routing and canonical reading order, see [AGENTS.md](AGENTS.md).

---

# High Level Structure

The system is divided into domains:

```
content - authored game data
simulation - deterministic game engine
authoring - pack drafts and editing rules
persistence - save/load/export
reporting - summaries and sharing
ui - game Vue interface
studio - separate authoring app
```

Simulation must remain independent from UI and browser concerns.
These are ownership boundaries, not a ban on domain dependencies: simulation consumes content models, and persistence and reporting consume simulation records. The game and Studio share domain code, but not each other's UI.

---

# Core Concepts

## Scenario

A scenario defines:

- starting scores
- stakeholders
- available cards
- possible events
- maximum turns
- victory/failure conditions

Scenarios are versioned content files.

---

## Scenario Bundle

Before a run starts, the system builds a **scenario bundle**.

A scenario bundle contains all content needed for the scenario:

- scenario definition
- scores
- stakeholders
- stakeholder reaction rules
- cards
- events
- delayed effects
- outcome definitions

The bundle must be fully validated and contain no missing references.

The simulation engine only depends on the scenario bundle.

---

# Simulation Engine

The simulation engine exposes the following API:

- `create_engine`
- `create_run`
- `get_turn_briefing`
- `play_turn`
- `consult_archives`
- `get_run_outcome`

`get_run_outcome` returns the current or final outcome state for the overall run.

`play_turn` plays one architecture card from the current **hand**. `consult_archives` spends a turn replacing a hand card from the deck without resolving card effects; aftershocks, events, and stakeholders still resolve. Both are simulation rules, not UI filters.

Fairness audits use two runner policies: **player-true** (legal hand plus consult; this is the pass gate) and a **full-pool oracle** (diagnostic catalog bot). Catalog-only recovery is an info finding, not a reason to reopen the satchel. See [docs/GAMEPLAY_V2.md](docs/GAMEPLAY_V2.md).

These APIs should be defined with explicit TypeScript interfaces.

The engine operates entirely on:

- `scenario_bundle`
- `game_state`
- deterministic rule evaluation

---

# Game State

Game state contains the mutable state of a run.

Key elements include:

- current turn
- score values
- stakeholder satisfaction
- current hand and remaining playable deck
- queued delayed effects
- turn history
- run analytics

Game state must be serializable.

---

# Turn Resolution Pipeline

The simulation uses a detailed canonical phase vocabulary for runtime records and future extensibility. The current engine implementation may group these into a smaller orchestration sequence — Architectural Aftershocks, Player Action, System Event, Stakeholder Resolution, and Turn Wrap-Up — as long as the runtime model remains compatible with the fuller phase model.

Each turn follows this sequence:

1. **Architectural Aftershocks**

   Delayed effects scheduled from earlier turns resolve.

2. **Player Action**

   The selected action card resolves.

3. **System Event**

   One scenario event may trigger.

4. **Stakeholder Resolution**

   Stakeholders react to the current state.

5. **Turn Wrap-Up**

   - score totals updated
   - history entry recorded
   - outcome checks executed

Stakeholder rules run **once per turn** and do not recursively trigger new stakeholder evaluations.

## Canonical Turn Phases

The simulation uses the following canonical turn phases:

- `turn_start`
- `architectural_aftershocks`
- `turn_briefing`
- `action_selection`
- `action_resolution`
- `event_resolution`
- `stakeholder_resolution`
- `turn_wrap_up`
- `run_outcome_check`
- `completed`

In the current implementation, delayed effects resolve only during `architectural_aftershocks`, even though runtime records may use the broader phase vocabulary for future extensibility.

## Stakeholder Satisfaction Scale

Stakeholder satisfaction is modeled as a numeric value on a 0–100 scale.

- `0` represents complete loss of support
- `50` represents a neutral midpoint
- `100` represents maximum support

Scenarios define starting stakeholder values. Stakeholder content defines threshold ranges such as critical, low, neutral, and supportive.

## Transient vs Persisted Turn Records

`turn_resolution_context` is a transient runtime structure used during turn execution and immediate UI handoff.

It is not the canonical persisted record of a run.

Completed turns are archived as `turn_history_entry` objects in `game_state.history`.

If future versions require mid-turn save/resume, persistence of partial turn context should be introduced explicitly rather than assumed.

---

# Determinism

The simulation must produce identical results given:

- the same seed
- the same scenario bundle
- the same action sequence

All randomness must use a seeded random generator.

---

# Code Structure

```
src/domains/content
src/domains/simulation
src/domains/authoring
src/domains/persistence
src/domains/reporting
src/ui
studio/src
```

Simulation must not import UI or browser APIs.

---

# TypeScript Policy

The project uses TypeScript to strengthen the correctness of the simulation engine and content contracts.

TypeScript is especially valuable in areas that contain structured data and rule evaluation.

These layers should be strongly typed:

- simulation engine
- scenario bundle structures
- content provider outputs
- persistence/export payloads
- reporting summaries
- shared runtime records

These components form the deterministic core of the system and benefit from explicit type contracts.

---

## UI Layer

The UI layer may use TypeScript but should remain lightweight.

UI components should not introduce complex type abstractions or heavy generic patterns.

The purpose of UI typing is simply to:

- clarify props
- clarify store state
- ensure compatibility with engine outputs

UI code should remain readable and approachable.

---

## Content Validation Boundary

Content files are stored as JSON and are not trusted until validated.

Content loading follows this flow:

1. Load JSON files
2. Validate structure and references
3. Convert validated objects to typed domain structures
4. Build the `scenario_bundle`

The simulation engine operates only on validated, typed content.

This prevents invalid content from corrupting simulation state.

---

# UI Responsibilities

The UI layer:

- displays simulation results
- allows player interaction
- triggers engine actions

The UI must not implement simulation rules.

## UI Presentation Ownership and Terminology

The following presentation concepts are UI-only:

- scene selection for a run
- avatar role assignment for stakeholder visuals
- presentation-facing ending labeling

These concepts must not change simulation/domain behavior or leak into content validation boundaries.

Terminology for new UI/presentation work:

- `playerClass` = player-selected class at scenario start
- `endingType` = end-of-run outcome classification label in presentation surfaces
- `avatarRole` = UI-only fantasy visual role assigned to stakeholders

Use of `archetype` as a generic new term is discouraged. Legacy engine/content references to archetype criteria may remain for compatibility while presentation surfaces migrate to `endingType` naming.

---

# Persistence Responsibilities

Persistence manages:

- save files
- run exports
- import functionality

Persistence must not change simulation behavior.

Save files restore `game_state`, including the legal hand and remaining deck. Exact-run exports are format v2: `turn_intents` is the replay sequence (`play_card` or `consult_archives`). `action_sequence` lists only architecture cards that were actually played. Legacy v1 exact-run files still import as all `play_card` intents.

---

# Reporting

Reporting produces:

- end-of-run summaries
- shareable results
- run analysis

Reporting reads simulation history but does not modify state.

---

## Outcome Classification Progression

The simulation supports outcome tiers and legacy archetype criteria.

If outcome tier classification is completed before legacy archetype criteria classification, handling should remain an explicit stub rather than implicit or ad hoc behavior, and should be completed before final end-of-run presentation and sharing are considered complete.

In UI/player-facing surfaces, use `endingType` terminology.

---

## Outcome Snapshot in Persistence

Persistence exports store an `outcome_snapshot`, which is a stable summary of the run’s current or final outcome.

This snapshot is intended for:

- display
- sharing
- inspection
- deterministic run export

It is not required to duplicate every internal detail of the simulation engine’s outcome-classification process.

---

## Exact Run Export Scope

Exact-run exports currently use a minimal deterministic schema. The game doesn't create or read them yet: they are ready in code (and record the pack's identity) for a future "download this run" feature.

They must include enough information to:

- identify the scenario and content version
- preserve seed-based determinism
- preserve player profile
- preserve turn history
- expose a stable summary of the current or final outcome

Exact-run exports are not yet required to be a full archival dump of all possible internal engine metadata.

---

## Community Content Packs and Studio

Community packs are launched ([ADR 0016](docs/adr/0016-community-packs-launched.md)). Studio is implemented through its launch-readiness pass, with production launch steps still outstanding in this checkout. See [docs/CONTENT_PACKS.md](docs/CONTENT_PACKS.md), [docs/PACK_STUDIO.md](docs/PACK_STUDIO.md), and [docs/adr/](docs/adr/README.md).

Boundaries and decisions:

- Packs are declarative data interpreted by the fixed engine. They never contain code, expressions, markup, or asset paths ([ADR 0001](docs/adr/0001-community-content-packs.md)).
- The content domain validates every field against a schema with resource limits, not only references. It resolves refs within a pack and its declared dependencies. External packs cannot override another pack's content.
- Stakeholder cast (`avatarRole`) is derived by the UI from the run seed, using a UI-local generator separate from the simulation's random stream; one function (`buildRunCast`) serves play, the end of the run, and the share card. Scenes are hand-picked for first-party scenarios and otherwise picked from the pack key and scenario id. Unknown scores get icons and colors from a fallback palette by position. Content carries no presentation fields ([ADR 0002](docs/adr/0002-presentation-cast-decoupled-from-content.md)).
- Remote sources are limited by an allowlist kept in the content domain ([ADR 0003](docs/adr/0003-remote-pack-source-allowlist.md)).
- Pack Studio is a separate app in `studio/` (its own Vite config, `@studio` alias and Netlify site). It may import `src/domains/*`, never `src/ui`, and the game never imports it. A pure `authoring` domain (`src/domains/authoring`) owns the editing model. `tests/architecture/studio_boundaries.test.ts` enforces all three ([ADR 0005](docs/adr/0005-pack-studio-as-separate-app.md), [docs/PACK_STUDIO.md](docs/PACK_STUDIO.md)).
- **Primary rule: a pack's worst case is unwanted text.** Pack data never reaches code execution, markup, navigation, network requests, or asset loading ([ADR 0014](docs/adr/0014-pack-keys-everywhere.md)).
- **Community packs live in their own place** ([ADR 0015](docs/adr/0015-community-packs-in-their-own-place.md)): the council lobby (`/play`) is first-party only. The bazaar (`/community`) lists imported packs, and each pack has its own table (`/community/<pack key>`). A community run is marked on the play screen, the results screen and the share card.
- **Identity is the pack key, derived from where a pack is published** ([ADR 0012](docs/adr/0012-pack-identity-from-source.md)). The registry, saves, storage, the lobby and run start all address packs by key and scenarios by (pack key, id, version). Content belongs to its pack: two packs may list the same file unless one depends on the other. Community packs depend only on first-party packs ([ADR 0013](docs/adr/0013-community-packs-depend-only-on-first-party.md)) and offer their own classes and challenge modifiers only at their own table (M3.10).

---

## Tutorial Architecture

Tutorial content is architecturally isolated from main game content.

### Content Namespace

Tutorial content resides under `content/tutorial/` with the same directory structure as main content (`scenarios/`, `cards/`, `scores/`, `events/`, etc.). The `TutorialContentProvider` extends `ContentProvider` with the base path `/content/tutorial`, ensuring tutorial resources never collide with main content.

### Tutorial Scripts

Tutorial scripts (`content/tutorial/scripts/`) define guided hint sequences. Each script is an ordered list of steps with lifecycle triggers. Scripts are loaded by the `TutorialContentProvider.loadTutorialScript()` method.

### UI Integration

The `useTutorialState()` composable manages tutorial mode as module-level reactive state. It tracks the current script, step index, and hint visibility. The game store advances tutorial triggers at lifecycle boundaries (intro dismissed → `run_start`, briefing refreshed → `turn_start`, turn resolved → `turn_end`, run complete → `run_end`).

### Boundary Rules

- Tutorial content provider **extends** the main content provider — it does not modify it.
- Tutorial state composable is UI-only — it does not touch the simulation engine.
- The simulation engine processes tutorial scenarios identically to normal scenarios — no special-casing.
