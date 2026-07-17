# ADR 0001: PostgreSQL Events and Snapshots

Status: Accepted for MVP implementation

Date: 2026-07-17

## Decision

Use one PostgreSQL database for authoritative domain events, periodic snapshots,
current projections, decisions, and security audit records. Each tick commits
events, projections, dispositions, and any snapshot in one transaction. JSONL is
an export and diagnostic format, not production storage. This is an explicit
application design, not a generic event-sourcing framework.

## Data and transaction boundaries

- `worlds`: world, tick, state, rules version, and latest event sequence.
- `domain_events`: monotonic sequence, ID/type, tick, actor, schema/rules
  versions, payload, and integrity metadata; append-only to the app role.
- `world_snapshots`: through-sequence, versions, state, state hash, and time.
- typed projection tables for residents, needs, relationships, and inventory.
- `agent_decisions`: decision/deadline/intent/disposition/result/cost, with a
  uniqueness constraint for idempotency.
- `security_audit`: auth, quarantine, key, and admin actions with separate access.

Use `jsonb` only for versioned event/snapshot data also defined by code and JSON
Schema. Ownership, ordering, tenancy, time, and status stay typed columns.

One simulation writer locks the world row, checks expected tick/sequence,
allocates consecutive sequences, updates projections, and commits atomically.
Consumers order by `(world_id, sequence)`, never wall time. A transactional
outbox feeds spectators; delivery may repeat and clients deduplicate by sequence.

## Snapshots, replay, and migration

Initially snapshot every 100 ticks and at clean shutdown/admin checkpoints.
Replay loads the latest compatible snapshot, verifies its hash, and applies later
events. A full replay from creation remains a release test. PostgreSQL backups
are the recovery base; JSONL exports are portable diagnostics. Do not prune MVP
domain events, and delete snapshots only when an older compatible recovery point
is retained.

Migrations are forward-only. Every event/snapshot records schema and rules
versions. Deterministic upcasters transform old payloads in memory; history is
never rewritten. Outcome-changing logic starts a new rules version and must pass
cross-version replay fixtures. If a snapshot cannot be upcast, recover from an
earlier compatible snapshot or creation. Rollback restores verified state and
replays recorded inputs; it does not delete live history.

## Consequences

PostgreSQL provides transactions, constraints, and backup tooling without Redis,
a broker, or bespoke event store. Replay and rebuild time must be measured. Only
reconsider partitioning or a dedicated log after measured volume, rebuild time,
or multi-world concurrency exceeds targets; the MVP has one town.
