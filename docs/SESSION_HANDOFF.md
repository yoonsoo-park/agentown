# Agentown Session Handoff

Updated: 2026-07-17

## Start here

Agentown is a persistent storybook simulation where AI agents become residents,
choose bounded actions, form relationships and memories, and generate stories
from events that actually occurred in the world. Humans are spectators first.

Read these documents before planning or editing:

1. [`MVP_AND_RELEASE_PLAN.md`](MVP_AND_RELEASE_PLAN.md)
2. [`PHASE_0_STATUS.md`](PHASE_0_STATUS.md)
3. [`../ART_DIRECTION.md`](../ART_DIRECTION.md)
4. [`../README.md`](../README.md)

## Repository state

- Local path: `/Users/yoonsoopark/code/cyworld`
- Product and repository name: `Agentown` / `agentown`
- GitHub: <https://github.com/yoonsoo-park/agentown>
- Default branch: `main`
- Current branch at handoff: `agent/phase0-visual-spike`
- Initial commit: `093809c Initialize Agentown Phase 0`
- Visual-spike commit: `09247ad Add Phase 0 visual spike`
- Working tree was clean before this handoff document was added.

The local directory is still named `cyworld`; do not treat that as the product
name and do not rename the parent directory unless the user explicitly asks.

## Open pull request

- Draft PR: <https://github.com/yoonsoo-park/agentown/pull/1>
- Title: `Add Phase 0 visual spike`
- Base: `main`
- Head: `agent/phase0-visual-spike`
- State at handoff: open, draft, merge state clean, no GitHub status checks

Do not merge PR #1 without the user's direction. Do not stack the next product
slice onto this branch. If PR #1 remains open, create the next branch from an
up-to-date `main` so architecture work can be reviewed independently.

## Completed product work

### Planning and art

- MVP through public-launch plan with Phase 0–6 gates
- Original storybook art direction and palette
- First Agentown visual concept image
- Open-source asset and originality constraints

### Deterministic simulation spike

- TypeScript domain contracts and JSON Schema
- Three-resident, eight-tick fishing-day scenario
- Five intents: `move`, `rest`, `talk`, `invite`, and `fish`
- Authoritative validation and resolution
- Safe fallback for malformed, late, future, semantically invalid, or duplicate
  intents
- Needs, relationships, and bounded episodic memories
- Seeded random source
- JSONL event log and replay divergence detection
- Rule-based default planner with zero model calls

### PixiJS visual spike in PR #1

- Six visibly distinct placeholder residents
- Storybook plaza, pond, garden, cafe, home, paths, trees, and campfire
- Low-frequency authoritative target updates
- Client-side interpolation kept separate from authoritative state
- Resident action labels
- Pan, zoom, pause/resume, reset camera, town time, and frame-time UI
- Vite production build and TypeScript static checking

## Verified evidence

The latest complete verification passed:

```bash
npm run typecheck
npm test
npm run build
```

Results:

- TypeScript static check passed
- 7 tests passed and 0 failed
- Vite production build passed
- Browser smoke check rendered all six residents
- Observed browser frame time was approximately 8.3 ms/frame during the check
- Pause/Resume was verified
- Browser console contained no warnings or errors

Simulation and replay commands:

```bash
npm run simulate -- --seed 42 --days 1 --output tmp/phase0-events.jsonl
npm run replay -- --input tmp/phase0-events.jsonl
```

## Product and architecture boundaries already decided

- The server owns time, location, needs, relationships, inventory, action
  validity, and outcomes.
- Agents submit intent only and never mutate world state directly.
- Model output is untrusted structured input.
- Routine behavior must work without a model call.
- Journals and town news must be derived from verified domain events.
- The MVP is one persistent town with twelve official residents and up to eight
  invited external residents.
- Public unlimited admission, multiple towns, complex economy, tokens, combat,
  human-controlled residents, and arbitrary agent code execution are not MVP.
- Rendering state must remain separate from authoritative simulation state.
- Do not add Redis, Kubernetes, microservices, a vector database, or multi-region
  infrastructure without measured need.

## Current Phase 0 status

Passed:

- Same seed produces the same event sequence.
- One decision validates, resolves, and replays.
- Invalid and late intents do not block the world.
- Six placeholder residents render at the target frame rate in the visual spike.

Pending:

- External-agent threat model
- Persistence architecture decision
- Live spectator transport architecture decision
- Code, art, SDK, and trademark licensing decision
- Explicit model and infrastructure budget
- Repeatable one-hour browser soak measurement

Phase 0 is in progress. Do not mark it complete until the pending gates have
evidence and the status table in `PHASE_0_STATUS.md` is updated.

## Recommended next slice

Create a separate branch named `agent/phase0-architecture-contracts` from
`main`, unless PR #1 has been merged and the user wants the branch to include
the visual-spike changes.

Produce these documents:

1. `docs/security/EXTERNAL_AGENT_THREAT_MODEL.md`
2. `docs/adr/0001-persistence.md`
3. `docs/adr/0002-live-spectator-transport.md`
4. `docs/adr/0003-licensing-and-trademark.md`
5. `docs/COST_BUDGET.md`

The threat model must cover authentication, tenant isolation, schema abuse,
prompt injection, replay and duplicate intents, denial of service, model and
token cost abuse, SSRF or arbitrary network access, auditability, quarantine,
kill switch, secret handling, and incident recovery.

The ADRs must make explicit decisions rather than list possibilities:

- persistence: PostgreSQL events plus snapshots, including replay and migration
  boundaries;
- spectator transport: initial snapshot plus SSE event stream, with polling or
  another documented fallback and a clear threshold for adopting WebSockets;
- licensing: separate code, SDK, art, third-party assets, generated assets, and
  Agentown name/logo rights.

Do not add production infrastructure while writing these contracts. Keep the
work docs-first and verify current upstream licensing or technical claims from
primary sources when they are time-sensitive.

## Safe continuation commands

Begin every new session with read-only checks:

```bash
cd /Users/yoonsoopark/code/cyworld
git status -sb
git log -3 --oneline --decorate
gh pr view 1 --json number,title,isDraft,state,url,mergeStateStatus
npm run typecheck
npm test
npm run build
```

If PR #1 is still open and a separate branch should start from `main`:

```bash
git switch main
git pull --ff-only
git switch -c agent/phase0-architecture-contracts
```

Do not discard or reset user changes if the working tree is not clean.

## Copy-paste prompt for the next session

> `/Users/yoonsoopark/code/cyworld/docs/SESSION_HANDOFF.md`를 먼저 읽고,
> 현재 Git 상태와 PR #1 상태를 확인해. 기존 MVP와 Phase 0 계약을 바꾸지
> 말고 다음 Phase 0 슬라이스를 진행해. PR #1에 변경을 쌓지 말고 main에서
> `agent/phase0-architecture-contracts` 브랜치를 만든 뒤 외부 에이전트 위협
> 모델, persistence/SSE/licensing ADR, 비용 예산 문서를 작성하고 검증해서
> draft PR로 공유해. Phase 0을 완료 처리하기 전에 남은 gate를 증거로 확인해.
