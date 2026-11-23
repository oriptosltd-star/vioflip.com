// Didit KYC (didit.me) — session creation, status lookup, webhook verification.
// Pricing (decided 2026-11-18): free plan $0/month, $10 free credit/month,
// full KYC $0.33/check (ID $0.15 + passive liveness $0.10 + face match $0.05),
// ~30 free full checks/month, then $0.33/check pay-as-you-go.
// No live credentials exist: API key + workflow ID come from env vars only
// (DIDIT_API_KEY, DIDIT_WORKFLOW_ID, DIDIT_WEBHOOK_SECRET). When they are
// missing, createDiditSession returns { configured: false } instead of
// throwing — callers turn that into a 503 "kyc_not_configured" response.
// Never log or store raw ID images / selfies: only the Didit session id +
// status are persisted (User.diditSessionId / diditStatus, Module 2 schema).
//
// Didit API (docs.didit.me/integration/api-full-flow, current v3 contract):
//   Host: https://verification.didit.me
//   POST /v3/session/
//     Headers: x-api-key: <DIDIT_API_KEY>
//     Body:    { workflow_id, vendor_data, callback? }
//     Returns: { session_id, url, status, ... } (201 Created)
//   GET /v3/session/{session_id}/decision/
//     Returns the decision payload; status is one of "Approved" | "Declined"
//     | "In Review" | "In Progress" | "Abandoned" | "Expired" | "Not Started"
//     (exact casing varies; we normalise to lowercase).
//   Webhook: POST to /api/v1/webhooks/didit with JSON { session_id, status,
//     vendor_data, ... } and header X-Signature-V2 = HMAC-SHA256 over the
//     canonical JSON re-encoding (keys sorted recursively, compact
//     separators, whole-valued floats shortened to ints).
// Fixed 2026-11-18 (supervisor round 6): the previous base
// https://api.didit.me/v2 is not a documented Didit host — do not use it.

import { createHmac } from "crypto";

export type DiditStatus =
  | "approved"
  | "rejected"
  | "review"
  | "pending"
  | "abandoned";

export interface DiditSession {
  sessionId: string;
  url: string;
}

/** Returned by createDiditSession when Didit env vars are not set. */
export interface DiditNotConfigured {
  configured: false;
  reason: string;
}

/** Full KYC price in cents: $0.33/check; free credit $10/month ≈ 30 checks. */
export const DIDIT_FULL_KYC_CENTS = 33;

const DIDIT_API_BASE = "https://verification.didit.me/v3";

export function isDiditConfigured(): boolean {
  return Boolean(process.env.DIDIT_API_KEY && process.env.DIDIT_WORKFLOW_ID);
}

/** Thrown by getDiditSessionStatus when Didit env vars are not set. */
export class DiditNotConfiguredError extends Error {
  constructor() {
    super(
      "Didit is not configured: set DIDIT_API_KEY and DIDIT_WORKFLOW_ID",
    );
    this.name = "DiditNotConfiguredError";
  }
}

function diditHeaders(): Record<string, string> {
  const apiKey = process.env.DIDIT_API_KEY as string;
  return {
    "Content-Type": "application/json",
    "x-api-key": apiKey,
  };
}

/**
 * Create a Didit verification session for a user. The user completes ID +
 * selfie in Didit's hosted flow at the returned URL; the result arrives via
 * the webhook (POST /api/v1/webhooks/didit).
 * vendor_data carries our user id so the webhook can be matched to the user.
 */
export async function createDiditSession(
  userId: string,
): Promise<DiditSession | DiditNotConfigured> {
  if (!isDiditConfigured()) {
    return {
      configured: false,
      reason:
        "Didit is not configured: set DIDIT_API_KEY and DIDIT_WORKFLOW_ID",
    };
  }
  const res = await fetch(`${DIDIT_API_BASE}/session/`, {
    method: "POST",
    headers: diditHeaders(),
    body: JSON.stringify({
      workflow_id: process.env.DIDIT_WORKFLOW_ID,
      vendor_data: userId,
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Didit session creation failed (${res.status}): ${detail.slice(0, 200)}`,
    );
  }
  const data = (await res.json()) as Record<string, unknown>;
  const sessionId = data.session_id ?? data.sessionId;
  const url = data.session_url ?? data.url;
  if (typeof sessionId !== "string" || typeof url !== "string") {
    throw new Error("Didit session creation returned an unexpected payload");
  }
  return { sessionId, url };
}

/** Normalise a raw Didit status string to DiditStatus. */
export function parseDiditStatus(raw: unknown): DiditStatus {
  const s = String(raw ?? "").toLowerCase().replace(/[\s_-]+/g, " ").trim();
  if (s === "approved" || s === "approve" || s === "accepted") return "approved";
  if (s === "rejected" || s === "reject" || s === "declined" || s === "failed")
    return "rejected";
  if (s === "in review" || s === "review" || s === "manual review")
    return "review";
  if (s === "abandoned" || s === "expired" || s === "cancelled" || s === "canceled")
    return "abandoned";
  return "pending"; // "in progress", "created", "not started", unknown
}

/** Fetch the current status of a Didit session. */
export async function getDiditSessionStatus(
  sessionId: string,
): Promise<DiditStatus> {
  if (!process.env.DIDIT_API_KEY) throw new DiditNotConfiguredError();
  const res = await fetch(
    `${DIDIT_API_BASE}/session/${encodeURIComponent(sessionId)}/decision/`,
    { method: "GET", headers: diditHeaders() },
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Didit session lookup failed (${res.status}): ${detail.slice(0, 200)}`,
    );
  }
  const data = (await res.json()) as Record<string, unknown>;
  const decision = data.decision as Record<string, unknown> | undefined;
  return parseDiditStatus(data.status ?? decision?.status);
}

/**
 * Map a Didit status to our IdVerificationStatus enum.
 * review (flagged for manual review) and abandoned (user left the flow)
 * both map to "pending" — the user still needs to complete / be reviewed.
 */
export function mapDiditStatus(
  s: DiditStatus,
): "approved" | "rejected" | "pending" {
  if (s === "approved") return "approved";
  if (s === "rejected") return "rejected";
  return "pending";
}

/**
 * Canonical JSON re-encoding for Didit's X-Signature-V2: keys sorted
 * recursively, compact separators, whole-valued floats shortened to ints,
 * Unicode preserved (docs.didit.me/integration/api-full-flow).
 */
export function canonicalizeDiditJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    if (typeof value === "number" && Number.isInteger(value)) {
      return String(value);
    }
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalizeDiditJson).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(
    ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0),
  );
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${canonicalizeDiditJson(v)}`)
    .join(",")}}`;
}

function hmacHex(secret: string, data: string): string {
  return createHmac("sha256", secret).update(data).digest("hex");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verify a Didit webhook payload. If DIDIT_WEBHOOK_SECRET is set, the
 * signature must be a valid HMAC-SHA256 hex digest. Didit v3 sends
 * X-Signature-V2 over the canonical JSON re-encoding; a plain HMAC over
 * the raw body is also accepted as a fallback (both are keyed by the same
 * secret). If no secret is configured, accept-and-log with a warning
 * (dev only): set DIDIT_WEBHOOK_SECRET in production so forged webhooks
 * are rejected. Never log the payload body — it may reference ID
 * documents / selfies.
 */
export function verifyDiditWebhookSignature(
  rawBody: string,
  signature: string | null,
): boolean {
  const secret = process.env.DIDIT_WEBHOOK_SECRET;
  if (!secret) {
    console.warn(
      "[didit] DIDIT_WEBHOOK_SECRET not set — accepting webhook without signature verification",
    );
    return true;
  }
  if (!signature) return false;
  const sig = signature.replace(/^sha256=/, "").toLowerCase();
  try {
    const canonical = canonicalizeDiditJson(JSON.parse(rawBody));
    if (constantTimeEqual(sig, hmacHex(secret, canonical))) return true;
  } catch {
    // Not valid JSON — fall through to the raw-body check below.
  }
  return constantTimeEqual(sig, hmacHex(secret, rawBody));
}
