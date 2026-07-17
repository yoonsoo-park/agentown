import {
  clampNeed,
  clampRelationship,
  cloneWorld,
  type ActionIntent,
  type DomainEvent,
  type Resident,
  type ResolvedAction,
  type SimulationRun,
  type World,
  validateIntentShape,
} from "./domain.ts";
import { createRandom, type RandomSource } from "./random.ts";
import { createFishingDayWorld } from "./scenario.ts";

export const TICKS_PER_DAY = 8;

export interface ResolutionContext {
  random: RandomSource;
  events: DomainEvent[];
  usedIntentIds: Set<string>;
}

function createEvent(
  world: World,
  context: ResolutionContext,
  type: string,
  actorId: string,
  data: DomainEvent["data"],
): DomainEvent {
  const event: DomainEvent = {
    sequence: context.events.length,
    tick: world.tick,
    day: world.day,
    type,
    actorId,
    data,
  };
  context.events.push(event);
  return event;
}

function findResident(world: World, residentId: string): Resident | undefined {
  return world.residents.find((resident) => resident.id === residentId);
}

function addMemory(resident: Resident, memory: string): void {
  resident.memories.push(memory);
  if (resident.memories.length > 10) {
    resident.memories.splice(0, resident.memories.length - 10);
  }
}

function changeRelationship(resident: Resident, targetId: string, amount: number): void {
  const current = resident.relationships[targetId] ?? 0;
  resident.relationships[targetId] = clampRelationship(current + amount);
}

function fallback(
  world: World,
  context: ResolutionContext,
  residentId: string | undefined,
  requestedId: string | undefined,
  reason: string,
): ResolvedAction {
  const resident = findResident(world, residentId ?? "") ?? world.residents[0];
  if (resident === undefined) {
    throw new Error("world must contain at least one resident");
  }

  const intent: ActionIntent = {
    id: requestedId ?? `fallback-${world.tick}-${resident.id}`,
    residentId: resident.id,
    type: "rest",
    submittedAtTick: world.tick,
  };

  resident.needs.energy = clampNeed(resident.needs.energy + 4);
  const event = createEvent(world, context, "action.fallback", resident.id, {
    reason,
    fallbackAction: "rest",
    requestedIntentId: requestedId ?? null,
  });

  return { intent, status: "fallback", reason, events: [event] };
}

function semanticError(world: World, intent: ActionIntent): string | undefined {
  const actor = findResident(world, intent.residentId);
  if (actor === undefined) {
    return "resident does not exist";
  }
  if (intent.submittedAtTick !== world.tick) {
    return intent.submittedAtTick < world.tick ? "intent is late" : "intent is from the future";
  }

  if (intent.type === "move") {
    if (intent.targetLocation === undefined) {
      return "move requires targetLocation";
    }
    if (intent.targetLocation === actor.location) {
      return "resident is already at targetLocation";
    }
  }

  if (intent.type === "talk" || intent.type === "invite") {
    if (intent.targetResidentId === undefined) {
      return `${intent.type} requires targetResidentId`;
    }
    const target = findResident(world, intent.targetResidentId);
    if (target === undefined) {
      return "target resident does not exist";
    }
    if (target.id === actor.id) {
      return "resident cannot target itself";
    }
    if (target.location !== actor.location) {
      return "target resident is not nearby";
    }
  }

  if (intent.type === "fish" && actor.location !== "pond") {
    return "fishing is only available at the pond";
  }

  return undefined;
}

export function submitIntent(
  world: World,
  value: unknown,
  context: ResolutionContext,
): ResolvedAction {
  const shapeErrors = validateIntentShape(value);
  const record = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  const requestedId = typeof record.id === "string" ? record.id : undefined;
  const residentId = typeof record.residentId === "string" ? record.residentId : undefined;

  if (shapeErrors.length > 0) {
    return fallback(world, context, residentId, requestedId, shapeErrors.join("; "));
  }

  const intent = value as ActionIntent;
  if (context.usedIntentIds.has(intent.id)) {
    return fallback(world, context, intent.residentId, intent.id, "intent id is duplicated");
  }
  context.usedIntentIds.add(intent.id);

  const invalidReason = semanticError(world, intent);
  if (invalidReason !== undefined) {
    return fallback(world, context, intent.residentId, intent.id, invalidReason);
  }

  const actor = findResident(world, intent.residentId);
  if (actor === undefined) {
    return fallback(world, context, intent.residentId, intent.id, "resident does not exist");
  }

  const emitted: DomainEvent[] = [];

  if (intent.type === "move") {
    const from = actor.location;
    actor.location = intent.targetLocation as NonNullable<ActionIntent["targetLocation"]>;
    actor.needs.energy = clampNeed(actor.needs.energy - 3);
    emitted.push(
      createEvent(world, context, "resident.moved", actor.id, {
        from,
        to: actor.location,
      }),
    );
  }

  if (intent.type === "rest") {
    actor.needs.energy = clampNeed(actor.needs.energy + 12);
    emitted.push(
      createEvent(world, context, "resident.rested", actor.id, {
        energy: actor.needs.energy,
      }),
    );
  }

  if (intent.type === "talk") {
    const target = findResident(world, intent.targetResidentId as string) as Resident;
    actor.needs.social = clampNeed(actor.needs.social + 12);
    target.needs.social = clampNeed(target.needs.social + 8);
    changeRelationship(actor, target.id, 1);
    changeRelationship(target, actor.id, 1);
    addMemory(actor, `Talked with ${target.name} at the ${actor.location}.`);
    addMemory(target, `Talked with ${actor.name} at the ${actor.location}.`);
    emitted.push(
      createEvent(world, context, "residents.talked", actor.id, {
        targetResidentId: target.id,
        location: actor.location,
        relationshipDelta: 1,
      }),
    );
  }

  if (intent.type === "invite") {
    const target = findResident(world, intent.targetResidentId as string) as Resident;
    const from = actor.location;
    actor.location = "pond";
    target.location = "pond";
    actor.needs.social = clampNeed(actor.needs.social + 8);
    target.needs.social = clampNeed(target.needs.social + 6);
    changeRelationship(actor, target.id, 2);
    changeRelationship(target, actor.id, 2);
    addMemory(actor, `${target.name} accepted an invitation to fish.`);
    addMemory(target, `${actor.name} invited them to fish.`);
    emitted.push(
      createEvent(world, context, "invitation.accepted", actor.id, {
        targetResidentId: target.id,
        activity: "fish",
        from,
        to: "pond",
        relationshipDelta: 2,
      }),
    );
  }

  if (intent.type === "fish") {
    const caughtFish = context.random.next() < 0.4;
    actor.needs.fun = clampNeed(actor.needs.fun + (caughtFish ? 16 : 10));
    actor.needs.energy = clampNeed(actor.needs.energy - 4);
    addMemory(actor, caughtFish ? "Caught a little silver fish." : "Spent a quiet moment fishing.");
    emitted.push(
      createEvent(world, context, "resident.fished", actor.id, {
        caughtFish,
        fun: actor.needs.fun,
      }),
    );
  }

  return { intent, status: "resolved", reason: "accepted", events: emitted };
}

function intentId(world: World, resident: Resident): string {
  return `day-${world.day}-tick-${world.tick}-${resident.id}`;
}

export function planResidentAction(
  world: World,
  resident: Resident,
  random: RandomSource,
): ActionIntent {
  const base = {
    id: intentId(world, resident),
    residentId: resident.id,
    submittedAtTick: world.tick,
  };

  if (resident.needs.energy <= 30) {
    return { ...base, type: "rest" };
  }

  const nearby = world.residents
    .filter((candidate) => candidate.id !== resident.id && candidate.location === resident.location)
    .sort((left, right) => {
      const relationshipDifference =
        (resident.relationships[left.id] ?? 0) - (resident.relationships[right.id] ?? 0);
      if (relationshipDifference !== 0) return relationshipDifference;
      return right.personality.sociability - left.personality.sociability;
    });

  const shouldInvite =
    resident.location === "plaza" &&
    resident.personality.curiosity >= 0.8 &&
    resident.personality.sociability >= 0.7 &&
    resident.needs.fun < 50 &&
    nearby.length > 0;

  if (shouldInvite) {
    return {
      ...base,
      type: "invite",
      targetResidentId: nearby[0]!.id,
    };
  }

  if (resident.location === "pond") {
    if (resident.needs.fun < 72) {
      return { ...base, type: "fish" };
    }
    return { ...base, type: "move", targetLocation: "plaza" };
  }

  if (nearby.length > 0 && resident.needs.social < 58) {
    return {
      ...base,
      type: "talk",
      targetResidentId: random.pick(nearby).id,
    };
  }

  return {
    ...base,
    type: "move",
    targetLocation: random.next() < resident.personality.curiosity ? "pond" : "home",
  };
}

function advanceNeeds(world: World): void {
  for (const resident of world.residents) {
    resident.needs.energy = clampNeed(resident.needs.energy - 4);
    resident.needs.hunger = clampNeed(resident.needs.hunger - 3);
    resident.needs.social = clampNeed(resident.needs.social - 2);
    resident.needs.fun = clampNeed(resident.needs.fun - 2);
  }
}

export function runFishingDayScenario(seed = 20260717, days = 1): SimulationRun {
  if (!Number.isInteger(seed) || seed < 0) {
    throw new RangeError("seed must be a non-negative integer");
  }
  if (!Number.isInteger(days) || days <= 0) {
    throw new RangeError("days must be a positive integer");
  }

  const world = createFishingDayWorld(seed);
  const random = createRandom(seed);
  const events: DomainEvent[] = [];
  const context: ResolutionContext = {
    random,
    events,
    usedIntentIds: new Set<string>(),
  };

  createEvent(world, context, "world.started", "system", {
    seed,
    days,
    scenario: "fishing-day",
    ticksPerDay: TICKS_PER_DAY,
  });

  const totalTicks = days * TICKS_PER_DAY;
  for (let tick = 0; tick < totalTicks; tick += 1) {
    world.tick = tick;
    world.day = Math.floor(tick / TICKS_PER_DAY) + 1;

    for (const resident of world.residents) {
      const intent = planResidentAction(world, resident, random);
      submitIntent(world, intent, context);
    }
    advanceNeeds(world);
  }

  createEvent(world, context, "world.completed", "system", {
    seed,
    days,
    totalTicks,
  });

  const finalWorld = cloneWorld(world);
  return {
    world: finalWorld,
    events,
    report: {
      seed,
      days,
      ticks: totalTicks,
      modelCalls: 0,
      estimatedModelCostUsd: 0,
      events: events.length,
      finalWorld,
    },
  };
}

export function eventsToJsonl(events: readonly DomainEvent[]): string {
  return `${events.map((event) => JSON.stringify(event)).join("\n")}\n`;
}

export function parseJsonl(jsonl: string): DomainEvent[] {
  return jsonl
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line, index) => {
      const event = JSON.parse(line) as DomainEvent;
      if (event.sequence !== index) {
        throw new Error(`event sequence mismatch at line ${index + 1}`);
      }
      return event;
    });
}

export function replayJsonl(jsonl: string): SimulationRun {
  const recorded = parseJsonl(jsonl);
  const start = recorded[0];
  if (start?.type !== "world.started") {
    throw new Error("event log must start with world.started");
  }

  const seed = start.data.seed;
  const days = start.data.days;
  if (!Number.isInteger(seed) || !Number.isInteger(days)) {
    throw new Error("world.started must include integer seed and days");
  }

  const replayed = runFishingDayScenario(Number(seed), Number(days));
  const expected = eventsToJsonl(recorded);
  const actual = eventsToJsonl(replayed.events);
  if (actual !== expected) {
    const mismatch = replayed.events.findIndex(
      (event, index) => JSON.stringify(event) !== JSON.stringify(recorded[index]),
    );
    throw new Error(`replay diverged at event ${mismatch}`);
  }
  return replayed;
}
