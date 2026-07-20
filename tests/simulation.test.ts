import assert from "node:assert/strict";
import test from "node:test";
import type { ActionIntent } from "../src/domain.ts";
import { createRandom } from "../src/random.ts";
import { createFishingDayWorld } from "../src/scenario.ts";
import {
  eventsToJsonl,
  replayJsonl,
  runFishingDayScenario,
  submitIntent,
  type ResolutionContext,
} from "../src/simulation.ts";

function context(seed = 7): ResolutionContext {
  return {
    random: createRandom(seed),
    events: [],
    usedIntentIds: new Set<string>(),
  };
}

test("the same seed produces an identical event log and final world", () => {
  const first = runFishingDayScenario(42, 1);
  const second = runFishingDayScenario(42, 1);

  assert.deepEqual(first.events, second.events);
  assert.deepEqual(first.world, second.world);
});

test("the fishing-day scenario creates an invitation, fishing, and relationship memory", () => {
  const run = runFishingDayScenario(42, 1);
  const invitation = run.events.find((event) => event.type === "invitation.accepted");
  const fishing = run.events.find((event) => event.type === "resident.fished");
  const moss = run.world.residents.find((resident) => resident.id === "moss");
  const pip = run.world.residents.find((resident) => resident.id === "pip");

  assert.ok(invitation);
  if (invitation === undefined) throw new Error("invitation event is missing");
  assert.equal(invitation.actorId, "moss");
  assert.equal(invitation.data.targetResidentId, "pip");
  assert.ok(fishing);
  assert.ok((moss?.relationships.pip ?? 0) >= 2);
  assert.ok((pip?.relationships.moss ?? 0) >= 2);
  assert.ok(moss?.memories.some((memory) => memory.includes("invitation")));
  assert.equal(run.report.modelCalls, 0);
});

test("an invalid intent shape resolves to a safe rest fallback", () => {
  const world = createFishingDayWorld(7);
  const result = submitIntent(
    world,
    { id: "invalid", residentId: "moss", type: "teleport", submittedAtTick: 0 },
    context(),
  );

  assert.equal(result.status, "fallback");
  assert.equal(result.intent.type, "rest");
  assert.match(result.reason, /type is invalid/);
  assert.equal(result.events[0]?.type, "action.fallback");
});

test("a late intent resolves to fallback without blocking the world", () => {
  const world = createFishingDayWorld(7);
  world.tick = 3;
  const intent: ActionIntent = {
    id: "late-intent",
    residentId: "moss",
    type: "rest",
    submittedAtTick: 2,
  };

  const result = submitIntent(world, intent, context());
  assert.equal(result.status, "fallback");
  assert.equal(result.reason, "intent is late");
});

test("a duplicate intent id resolves to fallback", () => {
  const world = createFishingDayWorld(7);
  const resolutionContext = context();
  const first: ActionIntent = {
    id: "same-id",
    residentId: "moss",
    type: "rest",
    submittedAtTick: 0,
  };
  const duplicate: ActionIntent = {
    id: "same-id",
    residentId: "pip",
    type: "rest",
    submittedAtTick: 0,
  };

  assert.equal(submitIntent(world, first, resolutionContext).status, "resolved");
  const result = submitIntent(world, duplicate, resolutionContext);
  assert.equal(result.status, "fallback");
  assert.equal(result.reason, "intent id is duplicated");
});

test("a JSONL event log replays without divergence", () => {
  const run = runFishingDayScenario(912, 2);
  const replayed = replayJsonl(eventsToJsonl(run.events));

  assert.deepEqual(replayed.events, run.events);
  assert.deepEqual(replayed.world, run.world);
});

test("replay rejects an altered event", () => {
  const run = runFishingDayScenario(912, 1);
  const altered = structuredClone(run.events);
  const event = altered.find((candidate) => candidate.type === "resident.fished");
  assert.ok(event);
  if (event === undefined) throw new Error("fishing event is missing");
  event.data.caughtFish = !event.data.caughtFish;

  assert.throws(() => replayJsonl(eventsToJsonl(altered)), /replay diverged/);
});
