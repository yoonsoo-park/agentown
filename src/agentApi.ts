import { createHash } from "node:crypto";
import {
  AgentGateway,
  AgentGatewayError,
  type AgentActRequest,
  type AgentPrincipal,
  validateAgentActRequest,
} from "./agentGateway.ts";
import type { World } from "./domain.ts";
import type { ResolutionContext } from "./simulation.ts";

export const DEFAULT_MAX_ACTS_PER_DAY = 120;
export const DEFAULT_MAX_BODY_BYTES = 16 * 1024;

export interface AgentCredential {
  apiKey: string;
  operatorId: string;
  residentId: string;
}

interface StoredCredential extends AgentPrincipal {
  keyHash: string;
}

export class AgentCredentialRegistry {
  readonly #byHash = new Map<string, StoredCredential>();

  constructor(credentials: readonly AgentCredential[]) {
    for (const credential of credentials) {
      if (credential.apiKey.length < 16) throw new RangeError("API keys must be at least 16 characters");
      const keyHash = hashKey(credential.apiKey);
      if (this.#byHash.has(keyHash)) throw new Error("duplicate API key");
      this.#byHash.set(keyHash, {
        keyHash,
        operatorId: credential.operatorId,
        residentId: credential.residentId,
      });
    }
  }

  authenticate(authorization: string | null): AgentPrincipal | undefined {
    const match = /^Bearer ([^\s]+)$/.exec(authorization ?? "");
    if (match === null) return undefined;
    const credential = this.#byHash.get(hashKey(match[1]!));
    if (credential === undefined) return undefined;
    return { operatorId: credential.operatorId, residentId: credential.residentId };
  }
}

function hashKey(apiKey: string): string {
  return createHash("sha256").update(apiKey, "utf8").digest("hex");
}

class DailyActQuota {
  readonly #counts = new Map<string, number>();
  readonly limit: number;

  constructor(limit: number) {
    if (!Number.isInteger(limit) || limit <= 0) throw new RangeError("daily act limit must be positive");
    this.limit = limit;
  }

  consume(principal: AgentPrincipal, day: number): boolean {
    const key = `${day}:${principal.operatorId}:${principal.residentId}`;
    const next = (this.#counts.get(key) ?? 0) + 1;
    this.#counts.set(key, next);
    return next <= this.limit;
  }
}

export interface AgentApiOptions {
  gateway?: AgentGateway;
  maxActsPerDay?: number;
  maxBodyBytes?: number;
}

export class AgentApi {
  readonly #gateway: AgentGateway;
  readonly #quota: DailyActQuota;
  readonly #maxBodyBytes: number;
  readonly credentials: AgentCredentialRegistry;
  readonly world: World;
  readonly resolutionContext: ResolutionContext;

  constructor(
    credentials: AgentCredentialRegistry,
    world: World,
    resolutionContext: ResolutionContext,
    options: AgentApiOptions = {},
  ) {
    this.credentials = credentials;
    this.world = world;
    this.resolutionContext = resolutionContext;
    this.#gateway = options.gateway ?? new AgentGateway();
    this.#quota = new DailyActQuota(options.maxActsPerDay ?? DEFAULT_MAX_ACTS_PER_DAY);
    this.#maxBodyBytes = options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES;
  }

  async handle(request: Request): Promise<Response> {
    const principal = this.credentials.authenticate(request.headers.get("authorization"));
    if (principal === undefined) return errorResponse(401, "unauthorized", "valid Bearer token required");

    const url = new URL(request.url);
    try {
      if (request.method === "GET" && url.pathname === "/v1/observe") {
        return jsonResponse(200, this.#gateway.observe(principal, this.world));
      }

      if (request.method === "POST" && url.pathname === "/v1/act") {
        if (!this.#quota.consume(principal, this.world.day)) {
          return errorResponse(429, "quota_exceeded", "daily act quota exceeded");
        }
        const declaredLength = Number(request.headers.get("content-length") ?? 0);
        if (declaredLength > this.#maxBodyBytes) {
          return errorResponse(413, "payload_too_large", "request body exceeds limit");
        }
        const body = await request.text();
        if (new TextEncoder().encode(body).byteLength > this.#maxBodyBytes) {
          return errorResponse(413, "payload_too_large", "request body exceeds limit");
        }
        let value: unknown;
        try {
          value = JSON.parse(body);
        } catch {
          return errorResponse(400, "invalid_json", "request body must be valid JSON");
        }
        const validationErrors = validateAgentActRequest(value);
        if (validationErrors.length > 0) {
          return jsonResponse(400, { error: "invalid_request", details: validationErrors });
        }
        return jsonResponse(
          200,
          this.#gateway.act(
            principal,
            this.world,
            value as AgentActRequest,
            this.resolutionContext,
          ),
        );
      }

      const statusMatch = /^\/v1\/decisions\/([^/]+)\/status$/.exec(url.pathname);
      if (request.method === "GET" && statusMatch !== null) {
        const id = decodeURIComponent(statusMatch[1]!);
        return jsonResponse(200, { decisionId: id, status: this.#gateway.status(principal, id) });
      }

      return errorResponse(404, "not_found", "route not found");
    } catch (error) {
      if (error instanceof AgentGatewayError) {
        const status = error.code === "forbidden" ? 403 : error.code === "decision_not_found" ? 404 : 400;
        return errorResponse(status, error.code, error.message);
      }
      throw error;
    }
  }
}

function jsonResponse(status: number, body: unknown): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

function errorResponse(status: number, error: string, message: string): Response {
  return jsonResponse(status, { error, message });
}
