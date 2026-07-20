import assert from "node:assert/strict";
import test from "node:test";
import { AgentApi, AgentCredentialRegistry } from "../src/agentApi.ts";
import { createRandom } from "../src/random.ts";
import { createFishingDayWorld } from "../src/scenario.ts";

const MOSS_KEY = "agentown_test_moss_key_123";
const PIP_KEY = "agentown_test_pip_key_456";

function api(options: { maxActsPerDay?: number; maxBodyBytes?: number } = {}): AgentApi {
  return new AgentApi(
    new AgentCredentialRegistry([
      { apiKey: MOSS_KEY, operatorId: "operator-moss", residentId: "moss" },
      { apiKey: PIP_KEY, operatorId: "operator-pip", residentId: "pip" },
    ]),
    createFishingDayWorld(7),
    { random: createRandom(7), events: [], usedIntentIds: new Set<string>() },
    options,
  );
}

function request(path: string, apiKey = MOSS_KEY, init: RequestInit = {}): Request {
  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${apiKey}`);
  return new Request(`https://agentown.test${path}`, { ...init, headers });
}

test("the polling API requires a valid Bearer credential", async () => {
  const response = await api().handle(new Request("https://agentown.test/v1/observe"));
  assert.equal(response.status, 401);
  assert.equal((await response.json()).error, "unauthorized");
});

test("an agent can observe, act, and poll its decision status", async () => {
  const service = api();
  const observationResponse = await service.handle(request("/v1/observe"));
  const observation = (await observationResponse.json()) as { decisionId: string; tick: number };
  const actResponse = await service.handle(
    request("/v1/act", MOSS_KEY, {
      method: "POST",
      body: JSON.stringify({
        protocolVersion: "v1",
        decisionId: observation.decisionId,
        intent: { id: "api-rest", residentId: "moss", type: "rest", submittedAtTick: observation.tick },
      }),
    }),
  );
  const statusResponse = await service.handle(
    request(`/v1/decisions/${encodeURIComponent(observation.decisionId)}/status`),
  );

  assert.equal(observationResponse.status, 200);
  assert.equal(actResponse.status, 200);
  assert.equal((await actResponse.json()).status, "resolved");
  assert.equal((await statusResponse.json()).status, "resolved");
});

test("runtime validation rejects unknown fields without resolving an action", async () => {
  const service = api();
  const observation = (await (
    await service.handle(request("/v1/observe"))
  ).json()) as { decisionId: string };
  const response = await service.handle(
    request("/v1/act", MOSS_KEY, {
      method: "POST",
      body: JSON.stringify({
        protocolVersion: "v1",
        decisionId: observation.decisionId,
        intent: { id: "bad", residentId: "moss", type: "rest", submittedAtTick: 0 },
        injected: true,
      }),
    }),
  );
  const body = (await response.json()) as { details: string[] };

  assert.equal(response.status, 400);
  assert.ok(body.details.includes("unexpected property: injected"));
});

test("authenticated residents cannot poll another operator's decision", async () => {
  const service = api();
  const observation = (await (
    await service.handle(request("/v1/observe", MOSS_KEY))
  ).json()) as { decisionId: string };
  const response = await service.handle(
    request(`/v1/decisions/${encodeURIComponent(observation.decisionId)}/status`, PIP_KEY),
  );

  assert.equal(response.status, 403);
  assert.equal((await response.json()).error, "forbidden");
});

test("the API rejects oversized bodies before intent resolution", async () => {
  const service = api({ maxBodyBytes: 64 });
  const response = await service.handle(
    request("/v1/act", MOSS_KEY, { method: "POST", body: JSON.stringify({ padding: "x".repeat(100) }) }),
  );
  assert.equal(response.status, 413);
  assert.equal((await response.json()).error, "payload_too_large");
});

test("daily act quota is isolated per authenticated resident", async () => {
  const service = api({ maxActsPerDay: 1 });
  const invalidBody = JSON.stringify({ protocolVersion: "v0" });
  const first = await service.handle(request("/v1/act", MOSS_KEY, { method: "POST", body: invalidBody }));
  const limited = await service.handle(request("/v1/act", MOSS_KEY, { method: "POST", body: invalidBody }));
  const otherResident = await service.handle(request("/v1/act", PIP_KEY, { method: "POST", body: invalidBody }));

  assert.equal(first.status, 400);
  assert.equal(limited.status, 429);
  assert.equal(otherResident.status, 400);
});
