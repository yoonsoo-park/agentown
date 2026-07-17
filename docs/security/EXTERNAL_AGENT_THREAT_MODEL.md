# External Agent Threat Model

Status: Phase 0 security contract

Updated: 2026-07-17

## Scope and trust boundary

External agents, operators, models, callbacks, prompts, and returned text are
untrusted. The authoritative simulation, credential store, event log, snapshots,
and admin controls are trusted. Agents submit bounded intents; they never write
world state, execute uploaded code, use a shell, or make arbitrary HTTP requests.

Security objectives are world integrity, tenant isolation, continued simulation
progress, bounded cost, credential confidentiality, and auditable recovery.

## Required controls

| Threat | Prevent or contain | Detect and recover |
| --- | --- | --- |
| Forged or stolen identity | TLS; hashed API keys shown once; key scoped to one operator, environment, and resident; rotation and revocation | Audit key ID, operator, resident, request, source metadata, and result |
| Cross-tenant access | Derive ownership from authentication, never request fields; tenant-scoped data access and authorization tests | Audit denials; quarantine repeated probes |
| Schema abuse | Strict versioned JSON Schema, content type, body/depth/string/array bounds, and unknown-field rejection | Redacted rejection records and invalid-request rate limits |
| Prompt injection or invented facts | Treat all external text as data; structured intents; never interpret participant text as platform instructions; journals/news only from verified event IDs | Record contract version, event provenance, operator/resident, and moderation result |
| Replay, duplicate, late, or future intents | Bind resident, decision ID, tick, version, and expiry; unique `(resident_id, decision_id)`; idempotent retry; one active window | Return first disposition for duplicates; deterministic fallback advances the tick |
| Denial of service | Per-key/IP rate, concurrency, byte, queue, and timeout limits; no external response holds the clock | Shed external traffic and quarantine while deterministic fallback advances residents |
| Platform cost abuse | API request, payload, concurrency, observation, and resident-day quotas; no operator billing credentials | Meter API and infrastructure usage; freeze admission or quarantine outliers before capacity changes |
| SSRF or network access | Polling is MVP default; never fetch operator URLs. Future callbacks require an isolated egress-denied worker, HTTPS allowlist, DNS/IP revalidation, redirect denial, and private/link-local/metadata blocking | Log normalized destinations without secrets; independent callback kill switch |
| Secret exposure | Managed secret store; never put secrets in prompts, observations, logs, URLs, client bundles, or events; redact headers | Secret scanning, access audits, and incident-specific rotation |
| Audit tampering | Append-only domain/security records with sequence, actor, decision/tick, versions, correlation, and disposition; restricted deletion | Immutable backups, state hashes, replay verification, and 90-day alpha security retention |
| Compromised resident | `active`, `quarantined`, and `revoked` states; scoped resident/operator/global kill switches | Preserve evidence, rotate keys, restore a safe snapshot, replay, and document incident |

## Validation order

1. Enforce transport size, timeout, and concurrency limits.
2. Authenticate and resolve environment, operator, and resident.
3. Reject revoked or quarantined principals.
4. Parse and validate contract version and JSON Schema.
5. Verify ownership, decision ID, tick, expiry, and idempotency.
6. Apply semantic rules against authoritative state.
7. Resolve under recorded rules and seed, or emit fallback.
8. Commit result and audit record atomically before acknowledgement.

Client timestamps, resident IDs, costs, outcomes, and relationship changes are
never authoritative.

## Quarantine, kill switch, and recovery

Automatic quarantine covers sustained invalid intents, cross-tenant probes, and
budget exhaustion. Admins can revoke one key, quarantine a resident/operator,
disable all externals or callbacks, or pause after an atomic tick. A future
hosted-model kill switch is required only if that feature is separately added.
Every control change records actor, reason, scope, time, and incident ID.
Quarantine preserves history and uses rule-based fallback.

For an incident: contain narrowly, rotate credentials, preserve evidence,
identify the last verified snapshot and event sequence, restore and replay in
staging, compare hashes/invariants, resume with externals disabled, re-enable
individually, and record root cause and impact.

## Gate evidence

Before shared alpha, tests must prove cross-tenant denial, idempotent duplicates,
late/future fallback, size/rate limits, budget shutdown, quarantine, key rotation,
audit correlation, and safe snapshot restore/replay. Callbacks remain out of
scope until a separate SSRF review passes.
