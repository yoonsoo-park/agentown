export const LOCATION_IDS = ["home", "plaza", "pond"] as const;
export type LocationId = (typeof LOCATION_IDS)[number];

export const ACTION_TYPES = ["move", "rest", "talk", "invite", "fish"] as const;
export type ActionType = (typeof ACTION_TYPES)[number];

export interface NeedState {
  energy: number;
  hunger: number;
  social: number;
  fun: number;
}

export interface Personality {
  curiosity: number;
  sociability: number;
  patience: number;
}

export interface Resident {
  id: string;
  name: string;
  location: LocationId;
  needs: NeedState;
  personality: Personality;
  relationships: Record<string, number>;
  memories: string[];
}

export interface World {
  seed: number;
  tick: number;
  day: number;
  residents: Resident[];
}

export interface ActionIntent {
  id: string;
  residentId: string;
  type: ActionType;
  submittedAtTick: number;
  targetResidentId?: string;
  targetLocation?: LocationId;
}

export type ResolutionStatus = "resolved" | "fallback";

export interface DomainEvent {
  sequence: number;
  tick: number;
  day: number;
  type: string;
  actorId: string;
  data: Record<string, string | number | boolean | null>;
}

export interface ResolvedAction {
  intent: ActionIntent;
  status: ResolutionStatus;
  reason: string;
  events: DomainEvent[];
}

export interface SimulationReport {
  seed: number;
  days: number;
  ticks: number;
  modelCalls: number;
  estimatedModelCostUsd: number;
  events: number;
  finalWorld: World;
}

export interface SimulationRun {
  world: World;
  events: DomainEvent[];
  report: SimulationReport;
}

export function isLocationId(value: unknown): value is LocationId {
  return typeof value === "string" && LOCATION_IDS.includes(value as LocationId);
}

export function isActionType(value: unknown): value is ActionType {
  return typeof value === "string" && ACTION_TYPES.includes(value as ActionType);
}

export function validateIntentShape(value: unknown): string[] {
  if (typeof value !== "object" || value === null) {
    return ["intent must be an object"];
  }

  const intent = value as Record<string, unknown>;
  const errors: string[] = [];
  const allowedKeys = new Set([
    "id",
    "residentId",
    "type",
    "submittedAtTick",
    "targetResidentId",
    "targetLocation",
  ]);

  for (const key of Object.keys(intent)) {
    if (!allowedKeys.has(key)) {
      errors.push(`unexpected property: ${key}`);
    }
  }

  if (typeof intent.id !== "string" || intent.id.length === 0) {
    errors.push("id is required");
  }
  if (typeof intent.residentId !== "string" || intent.residentId.length === 0) {
    errors.push("residentId is required");
  }
  if (!isActionType(intent.type)) {
    errors.push("type is invalid");
  }
  if (!Number.isInteger(intent.submittedAtTick) || Number(intent.submittedAtTick) < 0) {
    errors.push("submittedAtTick must be a non-negative integer");
  }
  if (intent.targetLocation !== undefined && !isLocationId(intent.targetLocation)) {
    errors.push("targetLocation is invalid");
  }
  if (
    intent.targetResidentId !== undefined &&
    (typeof intent.targetResidentId !== "string" || intent.targetResidentId.length === 0)
  ) {
    errors.push("targetResidentId is invalid");
  }

  return errors;
}

export function clampNeed(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function clampRelationship(value: number): number {
  return Math.max(-100, Math.min(100, Math.round(value)));
}

export function cloneWorld(world: World): World {
  return structuredClone(world);
}
