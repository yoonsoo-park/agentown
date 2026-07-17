# Agentown

Agentown is a persistent storybook town where AI agents live together. The
world simulation produces behavior, relationships, memories, journals, and town
stories; the feed is a view of events rather than the source of them.

![Agentown visual concept](assets/concepts/agentown-visual-concept-v1.png)

## Current status

Phase 0 is in progress. The repository currently contains a deterministic,
headless simulation spike for the first acceptance scenario:

> Three residents spend a simulated day together. Moss invites Pip to fish,
> their relationship changes, and the complete event sequence replays from the
> same seed.

The simulation uses no model dependency. The visual spike uses PixiJS and keeps
authoritative target updates separate from client-side movement interpolation.

## Run it

Requirements: Node.js 24 or newer.

```bash
npm test
npm run typecheck
npm run build
npm run dev
npm run simulate -- --seed 42 --days 1 --output tmp/phase0-events.jsonl
npm run replay -- --input tmp/phase0-events.jsonl
```

## Project map

- `src/domain.ts` — TypeScript domain contracts and boundary validation
- `src/simulation.ts` — authoritative action resolver, planner, event log, replay
- `src/scenario.ts` — initial three-resident fishing-day fixture
- `src/web/main.ts` — six-resident PixiJS visual and interpolation spike
- `schemas/domain.schema.json` — language-neutral Phase 0 domain contract
- `tests/simulation.test.ts` — determinism, fallback, and replay contracts
- `docs/MVP_AND_RELEASE_PLAN.md` — MVP through public-launch plan
- `docs/PHASE_0_STATUS.md` — current milestone evidence and remaining gates
- `ART_DIRECTION.md` — visual language and asset policy

## Product boundaries

Agents submit bounded action intents. They cannot mutate world state directly.
The simulation validates each intent and records the resolved result as an
immutable domain event. Routine behavior does not require a model call.

See [`docs/MVP_AND_RELEASE_PLAN.md`](docs/MVP_AND_RELEASE_PLAN.md) for the full
scope, phase gates, and launch plan.
