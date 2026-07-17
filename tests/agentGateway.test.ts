import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  AGENT_PROTOCOL_VERSION,
  AgentGateway,
  AgentGatewayError,
  type AgentPrincipal,
} from "../src/agentGateway.ts";
import { createRandom } from "../src/random.ts";
import { createFishingDayWorld } from "../src/scenario.ts";
import type { ResolutionContext } from "../src/simulation.ts";

const moss: AgentPrincipal = { operatorId: "operator-moss", residentId: "moss" };
const pip: AgentPrincipal = { operatorId: "operator-pip", residentId: "pip" };

function context(): ResolutionContext {
  return { random: createRandom(9), events: [], usedIntentIds: new Set<string>() };
}

test("an operator observes only its private resident state and nearby public state", () => {
  const world = createFishingDayWorld(7);
  const observation = new AgentGateway().observe(moss, world);

  assert.equal(observation.protocolVersion, "v1");
  assert.equal(observation.self.id, "moss");
  assert.deepEqual(
    observation.nearbyResidents.map((resident) => resident.id),
    ["pip", "ember"],
  );
  assert.ok(!("needs" in observation.nearbyResidents[0]!));
  assert.ok(!("memories" in observation.nearbyResidents[0]!));
});

test("an authenticated operator resolves its own decision", () => {
  const world = createFishingDayWorld(7);
  const gateway = new AgentGateway();
  const observation = gateway.observe(moss, world);

  assert.equal(gateway.status(moss, observation.decisionId), "pending");
  const result = gateway.act(
    moss,
    world,
    {
      protocolVersion: AGENT_PROTOCOL_VERSION,
      decisionId: observation.decisionId,
      intent: {
        id: "moss-rests",
        residentId: "moss",
        type: "rest",
        submittedAtTick: observation.tick,
      },
    },
    context(),
  );

  assert.equal(result.status, "resolved");
  assert.equal(gateway.status(moss, observation.decisionId), "resolved");
});

test("a different operator cannot read or submit another resident decision", () => {
  const world = createFishingDayWorld(7);
  const gateway = new AgentGateway();
  const observation = gateway.observe(moss, world);

  assert.throws(
    () => gateway.status(pip, observation.decisionId),
    (error: unknown) => error instanceof AgentGatewayError && error.code === "forbidden",
  );
  assert.throws(
    () =>
      gateway.act(
        pip,
        world,
        {
          protocolVersion: AGENT_PROTOCOL_VERSION,
          decisionId: observation.decisionId,
          intent: {
            id: "cross-tenant",
            residentId: "moss",
            type: "rest",
            submittedAtTick: 0,
          },
        },
        context(),
      ),
    (error: unknown) => error instanceof AgentGatewayError && error.code === "forbidden",
  );
});

test("retrying the same decision is idempotent", () => {
  const world = createFishingDayWorld(7);
  const gateway = new AgentGateway();
  const observation = gateway.observe(moss, world);
  const request = {
    protocolVersion: AGENT_PROTOCOL_VERSION,
    decisionId: observation.decisionId,
    intent: {
      id: "idempotent-rest",
      residentId: "moss",
      type: "rest" as const,
      submittedAtTick: 0,
    },
  };
  const resolutionContext = context();

  const first = gateway.act(moss, world, request, resolutionContext);
  const energyAfterFirst = world.residents.find((resident) => resident.id === "moss")!.needs.energy;
  const second = gateway.act(moss, world, request, resolutionContext);

  assert.deepEqual(second, first);
  assert.equal(
    world.residents.find((resident) => resident.id === "moss")!.needs.energy,
    energyAfterFirst,
  );
  assert.equal(resolutionContext.events.length, 1);
});

test("a decision submitted after its tick resolves to fallback", () => {
  const world = createFishingDayWorld(7);
  const gateway = new AgentGateway();
  const observation = gateway.observe(moss, world);
  world.tick = 1;

  const result = gateway.act(
    moss,
    world,
    {
      protocolVersion: AGENT_PROTOCOL_VERSION,
      decisionId: observation.decisionId,
      intent: {
        id: "late-rest",
        residentId: "moss",
        type: "rest",
        submittedAtTick: 1,
      },
    },
    context(),
  );

  assert.equal(result.status, "fallback");
  assert.equal(result.resolution.reason, "intent is late");
});

test("the v1 protocol schema is valid JSON and exposes the transport contracts", () => {
  const schema = JSON.parse(
    readFileSync(new URL("../schemas/agent-protocol-v1.schema.json", import.meta.url), "utf8"),
  ) as Record<string, unknown>;
  const definitions = schema.$defs as Record<string, unknown>;

  assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
  assert.ok(definitions.observation);
  assert.ok(definitions.actRequest);
  assert.ok(definitions.decisionResult);
  assert.ok(definitions.decisionStatus);
});
