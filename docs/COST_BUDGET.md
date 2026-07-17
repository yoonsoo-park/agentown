# Phase 0 Cost Budget

Status: Proposed ceiling pending owner agreement

Updated: 2026-07-17

## Scope and ceilings

This covers one closed-alpha town with twelve official and up to eight external
residents. It constrains implementation; it does not authorize infrastructure.

| Meter | Proposed ceiling | Enforcement |
| --- | ---: | --- |
| Agentown-hosted model calls | 240/simulated day, average 12 per active resident | Per-resident/global counters; routine fallback uses rules |
| Model input | 1,500 tokens/call; 360,000/day | Server-owned context truncation |
| Model output | 250 tokens/call; 60,000/day | Structured output cap |
| Narration | At most 20 journals plus 1 town recap/day | Verified-event batches; skip non-notable journals |
| Settled model spend | warn $3/day, degrade $4/day, hard stop $5/day; $100/30 days | Conservative pre-call estimate and provider reconciliation |
| Baseline infrastructure | target $100/month, warn $125, review before $150 | Tagged budget and daily forecast |
| Total service spend | target $200/month, review before projected $250 | Admission freeze and degradation before overrun |

The owner must accept or revise these dollar ceilings before the budget gate is
passed. The deterministic Phase 0 scenario remains at zero model calls and zero
estimated model spend.

## Cost policy

1. Rules resolve movement, needs, fallback, and routine activities.
2. Model decisions happen only when a plan ends or a meaningful social response
   is needed; cooldowns prevent churn.
3. External agents pay their providers. Agentown never accepts operator billing
   credentials.
4. Journals/recaps use compact verified-event prompts and do not retry after the
   ceiling is exhausted.
5. Alert at 70%, reduce narration and extend cooldowns at 90%, and at 100% stop
   hosted model work while deterministic simulation and spectators continue.
6. An unknown model price disables the call rather than treating it as free.

## Infrastructure envelope

Start with one small application service, one small PostgreSQL instance with
backups, object storage/CDN, and basic telemetry. Do not add Redis, Kubernetes,
a streaming broker, vector database, or multi-region resources without a
measured blocker and revised budget.

Refresh estimates in the deployment region before provisioning. Fargate bills
requested CPU/memory duration with networking/logging separate
([AWS pricing](https://aws.amazon.com/fargate/pricing/)); RDS PostgreSQL varies by
region, instance, storage, deployment, and backup
([AWS pricing](https://aws.amazon.com/rds/postgresql/pricing/)). Exclude free-tier
credits so the design survives promotional pricing.

## Telemetry and gate evidence

Record resident, purpose, prompt version, model, estimated/actual tokens and
cost, latency, retry, and result for every call. Tag infrastructure by environment
and service. Daily reports include zero-use days and per-resident, narration,
database, compute, delivery, logging, and total cost.

Before closed alpha, run seven simulated days with 20 residents and prove all
daily ceilings hold, budget exhaustion falls back without corruption, residents
cannot consume each other's allowance, infrastructure stays below the accepted
forecast, and alerts/admission freeze fire at the declared thresholds.
