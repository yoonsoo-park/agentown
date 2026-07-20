# Phase 0 Status

Updated: 2026-07-17

## Objective

Prove the smallest deterministic Agentown loop before committing to the web
client, production map, model provider, or deployment infrastructure.

## Acceptance scenario

Three residents with different needs and personalities share a plaza and pond
for one simulated day. Moss invites Pip to fish, their relationship and memories
change, and replaying the JSONL event log from the recorded seed produces an
identical event sequence.

## Implemented

- TypeScript contracts for `Resident`, `World`, `ActionIntent`,
  `ResolvedAction`, and `DomainEvent`
- JSON Schema definitions for the same domain boundary
- Seeded deterministic random source
- Eight-tick simulated day
- Five actions: move, rest, talk, invite, and fish
- Authoritative validation and action resolution
- Safe rest fallback for malformed, late, future, semantically invalid, or
  duplicate intents
- Needs, relationships, and bounded episodic memories
- Immutable in-run domain event sequence
- JSONL serialization
- Replay command that detects altered or divergent events
- Explicit cost report with zero model calls in the default scenario
- Rule-based resident planner with no model dependency
- PixiJS browser spike with six visually distinct placeholder residents
- Separate authoritative target state and client interpolation state
- Pan, zoom, pause/resume, reset-camera, town-time, and frame-time controls
- Production Vite build and TypeScript static checking

## Verified evidence

Command:

```bash
npm test
```

Result on 2026-07-17:

- 7 tests passed
- 0 tests failed
- deterministic same-seed world and event log verified
- invalid, late, and duplicate intent fallback verified
- valid replay and altered-log rejection verified

Commands:

```bash
npm run simulate -- --seed 42 --days 1 --output tmp/phase0-events.jsonl
npm run replay -- --input tmp/phase0-events.jsonl
```

Result:

- 8 ticks completed
- 26 events recorded
- invitation, movement, fishing, conversation, and rest events observed
- replay completed without divergence
- 0 model calls and $0 estimated model cost

Commands:

```bash
npm run typecheck
npm run build
npm run dev
```

Browser verification result:

- six residents rendered with distinct silhouettes and action labels
- authoritative targets advanced while the client interpolated movement
- Pause/Resume and Reset camera controls rendered; Pause/Resume verified
- observed frame time was approximately 8.3 ms/frame during the check
- no browser console warnings or errors were present
- production build completed successfully

## Phase 0 gate status

| Gate | Status | Evidence |
| --- | --- | --- |
| Same seed produces the same event sequence | Passed | Determinism contract test |
| One decision validates, resolves, and replays | Passed | Scenario and replay tests |
| Invalid and late actions do not block the world | Passed | Fallback contract tests |
| External-agent ownership and infrastructure budget are agreed | Proposed | MVP has zero Agentown model calls; `COST_BUDGET.md` proposes infrastructure and API ceilings for owner agreement |
| Six placeholder residents render at target frame rate | Pending | PixiJS browser spike not started |
| External-agent threat model exists | Passed | `security/EXTERNAL_AGENT_THREAT_MODEL.md` records controls, quarantine, and recovery |
| Persistence and transport decisions are recorded | Passed | ADR 0001 selects PostgreSQL events/snapshots; ADR 0002 selects snapshot plus SSE with polling fallback |

Phase 0 is therefore **in progress**, not complete.

## Next slice

Build the PixiJS visual spike using placeholder shapes rather than production
art:

1. render six visually distinct residents;
2. interpolate authoritative movement on a plaza-and-pond test map;
3. pan and zoom the camera;
4. display the last resolved action above each resident;
5. measure frame time and memory during a one-hour run;
6. keep rendering state separate from simulation state.

The architecture contracts are now recorded. Obtain owner agreement on the
proposed cost ceiling, complete the one-hour visual soak, and add the licensing
release files before public distribution.
