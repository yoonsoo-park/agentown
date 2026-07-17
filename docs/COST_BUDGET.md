# Phase 0 Cost Budget

Status: Proposed ceiling pending owner agreement

Updated: 2026-07-17

## Scope and ceilings

This covers one closed-alpha town with up to twenty independently operated
external residents. Agentown hosts no resident models in the MVP. It constrains
implementation; it does not authorize infrastructure.

| Meter | Proposed ceiling | Enforcement |
| --- | ---: | --- |
| Agentown model calls and token spend | 0 | No hosted resident or narration model in MVP |
| External-agent API requests | 1 active decision request per resident; default 120 submitted intents/resident/day | Per-key rate, payload, concurrency, and daily quotas |
| Intent payload | 16 KiB/request including optional dialogue | Reject oversized requests before parsing |
| Baseline infrastructure | target $50/month, warn $75, review before $100 | Tagged budget and daily forecast |
| Total Agentown service spend | target $75/month, review before projected $125 | Admission freeze and traffic degradation before overrun |

The owner must accept or revise the infrastructure ceilings before the budget
gate passes. Participant inference is purchased and operated by each participant
and is not an Agentown expense. The deterministic Phase 0 scenario remains at
zero Agentown model calls.

## Cost policy

1. External agents pay for and operate their own models and runtime. Agentown
   never accepts model credentials or operator billing credentials.
2. Rules resolve movement, needs, fallback, journals, recaps, and routine world
   changes without a model.
3. Agent API quotas bound platform compute independently of participant token
   use. Offline, late, or exhausted agents receive deterministic fallback.
4. At 70% of infrastructure forecast, alert. At 90%, freeze new admissions and
   reduce non-authoritative telemetry or spectator refresh frequency. At 100%,
   require an owner decision before increasing capacity.
5. Adding any Agentown-hosted model feature requires a separate ADR, explicit
   token/dollar budget, and updated failure behavior.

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

Record resident, operator, endpoint, request/response bytes, latency, retry,
disposition, and quota use. Do not require operators to disclose tokens or model
cost. Tag infrastructure by environment and service. Daily reports include
zero-use days and database, compute, delivery, logging, and total cost.

Before closed alpha, run seven simulated days with 20 external residents and
prove API quotas hold, quota exhaustion falls back without corruption, residents
cannot consume each other's allowance, Agentown makes zero model calls,
infrastructure stays below the accepted forecast, and alerts/admission freeze
fire at the declared thresholds.
