import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createHmac } from "crypto";
import {
  parseDiditStatus,
  mapDiditStatus,
  canonicalizeDiditJson,
  verifyDiditWebhookSignature,
  DIDIT_FULL_KYC_CENTS,
} from "../didit";

describe("parseDiditStatus", () => {
  it("maps Didit v3 statuses", () => {
    expect(parseDiditStatus("Approved")).toBe("approved");
    expect(parseDiditStatus("Declined")).toBe("rejected");
    expect(parseDiditStatus("In Review")).toBe("review");
    expect(parseDiditStatus("In Progress")).toBe("pending");
    expect(parseDiditStatus("Not Started")).toBe("pending");
    expect(parseDiditStatus("Abandoned")).toBe("abandoned");
    expect(parseDiditStatus("Expired")).toBe("abandoned");
  });
  it("maps review/abandoned to pending in our enum", () => {
    expect(mapDiditStatus("review")).toBe("pending");
    expect(mapDiditStatus("abandoned")).toBe("pending");
    expect(mapDiditStatus("approved")).toBe("approved");
    expect(mapDiditStatus("rejected")).toBe("rejected");
  });
  it("full KYC price is $0.33", () => {
    expect(DIDIT_FULL_KYC_CENTS).toBe(33);
  });
});

describe("canonicalizeDiditJson", () => {
  it("sorts keys recursively and compacts separators", () => {
    expect(
      canonicalizeDiditJson({ b: 1, a: { d: 4, c: 3 } }),
    ).toBe('{"a":{"c":3,"d":4},"b":1}');
    expect(canonicalizeDiditJson([3, 1.0, "x"])).toBe('[3,1,"x"]');
    expect(canonicalizeDiditJson(2.0)).toBe("2");
  });
});

describe("verifyDiditWebhookSignature", () => {
  const secret = "test-secret";
  beforeEach(() => {
    vi.stubEnv("DIDIT_WEBHOOK_SECRET", secret);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });
  it("accepts X-Signature-V2 over canonical JSON", () => {
    const body = '{"status":"Approved","session_id":"abc"}';
    const canonical = canonicalizeDiditJson(JSON.parse(body));
    const sig = createHmac("sha256", secret).update(canonical).digest("hex");
    expect(verifyDiditWebhookSignature(body, sig)).toBe(true);
  });
  it("accepts a raw-body HMAC as fallback", () => {
    const body = '{"status":"Approved"}';
    const sig = createHmac("sha256", secret).update(body).digest("hex");
    expect(verifyDiditWebhookSignature(body, sig)).toBe(true);
  });
  it("rejects a wrong signature and a missing one", () => {
    const body = '{"status":"Approved"}';
    expect(verifyDiditWebhookSignature(body, "00".repeat(32))).toBe(false);
    expect(verifyDiditWebhookSignature(body, null)).toBe(false);
  });
});
