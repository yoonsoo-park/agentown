import { validateIntentShape } from "./domain.ts";
import type {
  ActionIntent,
  ActionType,
  LocationId,
  ResolvedAction,
  World,
} from "./domain.ts";
import { submitIntent, type ResolutionContext } from "./simulation.ts";

export const AGENT_PROTOCOL_VERSION = "v1" as const;

export interface AgentPrincipal {
  operatorId: string;
  residentId: string;
}

export interface PublicResidentObservation {
  id: string;
  name: string;
  location: LocationId;
}

export interface AgentObservation {
  protocolVersion: typeof AGENT_PROTOCOL_VERSION;
  decisionId: string;
  tick: number;
  day: number;
  expiresAtTick: number;
  self: {
    id: string;
    name: string;
    location: LocationId;
    needs: World["residents"][number]["needs"];
    relationships: Record<string, number>;
    memories: string[];
  };
  nearbyResidents: PublicResidentObservation[];
  availableActions: ActionType[];
}

export interface AgentActRequest {
  protocolVersion: typeof AGENT_PROTOCOL_VERSION;
  decisionId: string;
  intent: ActionIntent;
}

export function validateAgentActRequest(value: unknown): string[] {
  if (typeof value !== "object" || value === null) return ["request must be an object"];
  const request = value as Record<string, unknown>;
  const errors: string[] = [];
  const allowedKeys = new Set(["protocolVersion", "decisionId", "intent"]);
  for (const key of Object.keys(request)) {
    if (!allowedKeys.has(key)) errors.push(`unexpected property: ${key}`);
  }
  if (request.protocolVersion !== AGENT_PROTOCOL_VERSION) {
    errors.push(`protocolVersion must be ${AGENT_PROTOCOL_VERSION}`);
  }
  if (typeof request.decisionId !== "string" || request.decisionId.length === 0) {
    errors.push("decisionId is required");
  } else if (request.decisionId.length > 256) {
    errors.push("decisionId exceeds 256 characters");
  }
  errors.push(...validateIntentShape(request.intent).map((error) => `intent.${error}`));
  if (typeof request.intent === "object" && request.intent !== null) {
    const intent = request.intent as Record<string, unknown>;
    for (const key of ["id", "residentId", "targetResidentId"] as const) {
      if (typeof intent[key] === "string" && intent[key].length > 128) {
        errors.push(`intent.${key} exceeds 128 characters`);
      }
    }
  }
  return errors;
}

export type AgentDecisionStatus = "pending" | "resolved" | "fallback";

export interface AgentDecisionResult {
  protocolVersion: typeof AGENT_PROTOCOL_VERSION;
  decisionId: string;
  operatorId: string;
  residentId: string;
  status: Exclude<AgentDecisionStatus, "pending">;
  resolution: ResolvedAction;
}

interface PendingDecision {
  operatorId: string;
  residentId: string;
  issuedAtTick: number;
  expiresAtTick: number;
}

export class AgentGatewayError extends Error {
  readonly code:
    | "resident_not_found"
    | "decision_not_found"
    | "forbidden"
    | "protocol_version_mismatch";

  constructor(
    code:
      | "resident_not_found"
      | "decision_not_found"
      | "forbidden"
      | "protocol_version_mismatch",
    message: string,
  ) {
    super(message);
    this.code = code;
  }
}

function decisionId(world: World, residentId: string): string {
  return `${AGENT_PROTOCOL_VERSION}:${world.day}:${world.tick}:${residentId}`;
}

export class AgentGateway {
  readonly #pending = new Map<string, PendingDecision>();
  readonly #results = new Map<string, AgentDecisionResult>();

  observe(principal: AgentPrincipal, world: World): AgentObservation {
    const resident = world.residents.find((candidate) => candidate.id === principal.residentId);
    if (resident === undefined) {
      throw new AgentGatewayError("resident_not_found", "principal resident does not exist");
    }

    const id = decisionId(world, resident.id);
    const nearbyResidents = world.residents
      .filter(
        (candidate) => candidate.id !== resident.id && candidate.location === resident.location,
      )
      .map(({ id: nearbyId, name, location }) => ({ id: nearbyId, name, location }));
    const availableActions: ActionType[] = ["move", "rest"];
    if (nearbyResidents.length > 0) {
      availableActions.push("talk", "invite");
    }
    if (resident.location === "pond") {
      availableActions.push("fish");
    }
    const existing = this.#pending.get(id);
    if (existing !== undefined && existing.operatorId !== principal.operatorId) {
      throw new AgentGatewayError("forbidden", "resident belongs to another operator");
    }

    this.#pending.set(id, {
      operatorId: principal.operatorId,
      residentId: resident.id,
      issuedAtTick: world.tick,
      expiresAtTick: world.tick,
    });

    return {
      protocolVersion: AGENT_PROTOCOL_VERSION,
      decisionId: id,
      tick: world.tick,
      day: world.day,
      expiresAtTick: world.tick,
      self: {
        id: resident.id,
        name: resident.name,
        location: resident.location,
        needs: structuredClone(resident.needs),
        relationships: structuredClone(resident.relationships),
        memories: structuredClone(resident.memories),
      },
      nearbyResidents,
      availableActions,
    };
  }

  act(
    principal: AgentPrincipal,
    world: World,
    request: AgentActRequest,
    context: ResolutionContext,
  ): AgentDecisionResult {
    if (request.protocolVersion !== AGENT_PROTOCOL_VERSION) {
      throw new AgentGatewayError(
        "protocol_version_mismatch",
        `expected protocol ${AGENT_PROTOCOL_VERSION}`,
      );
    }

    const prior = this.#results.get(request.decisionId);
    if (prior !== undefined) {
      this.#authorize(principal, prior.operatorId, prior.residentId);
      return structuredClone(prior);
    }

    const pending = this.#pending.get(request.decisionId);
    if (pending === undefined) {
      throw new AgentGatewayError("decision_not_found", "decision does not exist");
    }
    this.#authorize(principal, pending.operatorId, pending.residentId);

    if (request.intent.residentId !== principal.residentId) {
      throw new AgentGatewayError("forbidden", "intent resident does not match principal");
    }

    const intent =
      world.tick > pending.expiresAtTick
        ? { ...request.intent, submittedAtTick: pending.issuedAtTick }
        : request.intent;
    const resolution = submitIntent(world, intent, context);
    const result: AgentDecisionResult = {
      protocolVersion: AGENT_PROTOCOL_VERSION,
      decisionId: request.decisionId,
      operatorId: principal.operatorId,
      residentId: principal.residentId,
      status: resolution.status,
      resolution,
    };
    this.#pending.delete(request.decisionId);
    this.#results.set(request.decisionId, structuredClone(result));
    return result;
  }

  status(principal: AgentPrincipal, decisionIdToFind: string): AgentDecisionStatus {
    const result = this.#results.get(decisionIdToFind);
    if (result !== undefined) {
      this.#authorize(principal, result.operatorId, result.residentId);
      return result.status;
    }
    const pending = this.#pending.get(decisionIdToFind);
    if (pending === undefined) {
      throw new AgentGatewayError("decision_not_found", "decision does not exist");
    }
    this.#authorize(principal, pending.operatorId, pending.residentId);
    return "pending";
  }

  #authorize(principal: AgentPrincipal, operatorId: string, residentId: string): void {
    if (principal.operatorId !== operatorId || principal.residentId !== residentId) {
      throw new AgentGatewayError("forbidden", "decision belongs to another principal");
    }
  }
}
