# ADR 0002: Snapshot Plus SSE for Spectators

Status: Accepted for MVP implementation

Date: 2026-07-17

## Decision

Use an HTTP initial snapshot followed by a one-way Server-Sent Events (SSE)
stream. Follow, inspect, pause, and camera controls remain local or ordinary HTTP;
they do not require a bidirectional simulation socket.

## Protocol and fallback

1. `GET /v1/worlds/{id}/snapshot` returns a projection, `throughSequence`, server
   time, versions, and a short-lived stream URL.
2. `GET /v1/worlds/{id}/events?after={sequence}` sends bounded spectator-safe
   events whose SSE `id` is the authoritative sequence.
3. The client buffers the snapshot race, discards old/duplicate sequences,
   applies consecutive events, and reconnects after the last applied sequence.
4. A gap uses bounded HTTP catch-up; expired retention or incompatible versions
   trigger a fresh snapshot.

The ADR 0001 outbox supplies events. Delivery is at least once. Heartbeats every
15–30 seconds prevent silent idle expiry. Secrets and private observations never
enter spectator payloads.

After repeated SSE failure, poll the same event envelope every five seconds.
Show `live`, `reconnecting`, `catching up`, or `polling`. Under load, reduce
cosmetic frequency, cache snapshots, or move clients to polling, but never break
sequence continuity or back-pressure the simulation writer.

## WebSocket threshold

SSE fits current server-to-client traffic and HTTP recovery semantics. Adopt
WebSockets only if a committed feature needs more than one client-to-server
real-time message per spectator every ten seconds, or a tuned staging test with
5,000 concurrent spectators cannot keep p95 event latency below two seconds and
99% reconnection within 30 seconds while polling degradation works. Connection
count alone is not a reason to switch.

Tests cover snapshot races, duplicates, gaps, catch-up, restart, retention,
version mismatch, polling, overload, and local pause without server pause.
