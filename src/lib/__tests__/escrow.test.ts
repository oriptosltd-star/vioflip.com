// Escrow deadline math, transition guard, deposit matching.
// Run: npx vitest run src/lib/__tests__/escrow.test.ts
import { describe, expect, it } from "vitest";
import {
  addDays,
  canTransition,
  confirmDeadline,
  coverUntil,
  deliveryDeadline,
  isAutoRefundDue,
  youtubeHoldUntil,
} from "../escrow";
import { matchDeposit, verifyTxid } from "../payments/usdt";
import type { PendingDeposit } from "../payments/usdt";

const day = 24 * 60 * 60 * 1000;
const bought = new Date("2026-11-18T11:00:00Z");
const delivered = new Date("2026-11-19T11:00:00Z");

describe("deadline math", () => {
  it("delivery deadline is buy + 3 days", () => {
    expect(deliveryDeadline(bought).getTime()).toBe(bought.getTime() + 3 * day);
  });

  it("confirm deadline is delivery + 3 days", () => {
    expect(confirmDeadline(delivered).getTime()).toBe(delivered.getTime() + 3 * day);
  });

  it("YouTube hold is delivery + 7 days", () => {
    expect(youtubeHoldUntil(delivered).getTime()).toBe(delivered.getTime() + 7 * day);
  });

  it("cover window is delivery + 14 days", () => {
    expect(coverUntil(delivered).getTime()).toBe(delivered.getTime() + 14 * day);
  });

  it("addDays handles month boundaries", () => {
    expect(addDays(new Date("2026-01-30T00:00:00Z"), 3).getUTCDate()).toBe(2);
  });
});

describe("isAutoRefundDue", () => {
  it("due when past delivery deadline and not delivered", () => {
    const deadline = deliveryDeadline(bought);
    expect(
      isAutoRefundDue("paid", deadline, new Date(deadline.getTime() + 1000)),
    ).toBe(true);
    expect(
      isAutoRefundDue("delivering", deadline, new Date(deadline.getTime() + 1000)),
    ).toBe(true);
  });

  it("not due before the deadline, or once delivered/confirmed", () => {
    const deadline = deliveryDeadline(bought);
    expect(isAutoRefundDue("paid", deadline, bought)).toBe(false);
    expect(
      isAutoRefundDue("confirming", deadline, new Date(deadline.getTime() + day)),
    ).toBe(false);
    expect(isAutoRefundDue("paid", null, new Date())).toBe(false);
  });
});

describe("canTransition", () => {
  const deadline = deliveryDeadline(bought);

  it("deliver: allowed from paid/delivering before deadline", () => {
    expect(canTransition("paid", "deliver", { deliveryDeadlineAt: deadline, now: bought }).ok).toBe(true);
    expect(canTransition("delivering", "deliver", { deliveryDeadlineAt: deadline, now: bought }).ok).toBe(true);
    expect(canTransition("confirming", "deliver").ok).toBe(false);
    expect(
      canTransition("paid", "deliver", {
        deliveryDeadlineAt: deadline,
        now: new Date(deadline.getTime() + 1000),
      }),
    ).toEqual({ ok: false, reason: "delivery_deadline_passed" });
  });

  it("confirm: only from confirming, before the confirm deadline", () => {
    const cd = confirmDeadline(delivered);
    expect(canTransition("confirming", "confirm", { confirmDeadlineAt: cd, now: delivered }).ok).toBe(true);
    expect(canTransition("delivering", "confirm").ok).toBe(false);
    expect(
      canTransition("confirming", "confirm", {
        confirmDeadlineAt: cd,
        now: new Date(cd.getTime() + 1000),
      }),
    ).toEqual({ ok: false, reason: "confirm_deadline_passed" });
  });

  it("dispute: allowed pre-confirmation, blocked when already open", () => {
    expect(canTransition("confirming", "dispute").ok).toBe(true);
    expect(canTransition("safety_review", "dispute").ok).toBe(false);
    expect(canTransition("paid", "dispute", { disputeOpen: true })).toEqual({
      ok: false,
      reason: "dispute_already_open",
    });
  });

  it("cancel: allowed while funds are locked, never after safety review", () => {
    expect(canTransition("paid", "cancel").ok).toBe(true);
    expect(canTransition("confirming", "cancel").ok).toBe(true);
    expect(canTransition("safety_review", "cancel").ok).toBe(false);
    expect(canTransition("paid_out", "cancel").ok).toBe(false);
  });

  it("payout: only from safety_review, and after the YouTube hold", () => {
    const hold = youtubeHoldUntil(delivered);
    expect(canTransition("safety_review", "payout", { now: delivered }).ok).toBe(true);
    expect(
      canTransition("safety_review", "payout", {
        youtubeHoldUntilAt: hold,
        now: delivered,
      }),
    ).toEqual({ ok: false, reason: "youtube_hold_active" });
    expect(
      canTransition("safety_review", "payout", {
        youtubeHoldUntilAt: hold,
        now: new Date(hold.getTime() + 1000),
      }).ok,
    ).toBe(true);
    expect(canTransition("confirming", "payout").ok).toBe(false);
  });

  it("nothing is allowed once paid out", () => {
    for (const action of ["deliver", "confirm", "dispute", "cancel", "payout"] as const) {
      expect(canTransition("paid_out", action)).toEqual({
        ok: false,
        reason: "escrow_already_paid_out",
      });
    }
  });
});

describe("deposit matching", () => {
  const pending: PendingDeposit[] = [
    { id: "t1", userId: "u1", exactAmountCents: 10_037 },
    { id: "t2", userId: "u2", exactAmountCents: 10_042 },
  ];

  it("matches by exact-cent amount", () => {
    expect(matchDeposit(pending, 10_037)?.id).toBe("t1");
    expect(matchDeposit(pending, 10_042)?.id).toBe("t2");
  });

  it("returns null when nothing matches", () => {
    expect(matchDeposit(pending, 10_000)).toBeNull();
    expect(matchDeposit([], 10_037)).toBeNull();
  });

  it("txid match wins over amount", () => {
    const withTxid: PendingDeposit[] = [
      { id: "t1", userId: "u1", exactAmountCents: 10_037, txid: "abc123" },
      { id: "t2", userId: "u2", exactAmountCents: 10_042 },
    ];
    expect(matchDeposit(withTxid, 99_999, "abc123")?.id).toBe("t1");
  });

  it("verifyTxid never auto-credits: always pending_review", () => {
    const r = verifyTxid("0xdeadbeef");
    expect(r.status).toBe("pending_review");
    expect(r.txid).toBe("0xdeadbeef");
    expect(r.message).toMatch(/manual/i);
  });
});
