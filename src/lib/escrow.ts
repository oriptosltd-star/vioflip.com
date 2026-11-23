// 5-step escrow state machine. Source: docs/escrow-payments.md.
// paid -> delivering -> confirming -> safety_review -> paid_out
// Timers: 3-day delivery, 3-day buyer check, 7-day YouTube hold, 14-day cover.

export type EscrowStep =
  | "paid"
  | "delivering"
  | "confirming"
  | "safety_review"
  | "paid_out";

export const ESCROW_STEPS: EscrowStep[] = [
  "paid",
  "delivering",
  "confirming",
  "safety_review",
  "paid_out",
];

const NEXT: Record<Exclude<EscrowStep, "paid_out">, EscrowStep> = {
  paid: "delivering",
  delivering: "confirming",
  confirming: "safety_review",
  safety_review: "paid_out",
};

export function nextStep(step: EscrowStep): EscrowStep | null {
  return step === "paid_out" ? null : NEXT[step];
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export const DELIVERY_DAYS = 3;
export const BUYER_CHECK_DAYS = 3;
export const YOUTUBE_HOLD_DAYS = 7;
export const COVER_DAYS = 14;

// Deadline helpers. `from` is the buy time (Order.createdAt);
// `deliveredAt` is Order.deliveredAt.
export function deliveryDeadline(from: Date): Date {
  return addDays(from, DELIVERY_DAYS);
}

export function confirmDeadline(deliveredAt: Date): Date {
  return addDays(deliveredAt, BUYER_CHECK_DAYS);
}

export function youtubeHoldUntil(deliveredAt: Date): Date {
  return addDays(deliveredAt, YOUTUBE_HOLD_DAYS);
}

// Claims window: 14 days from delivery (G2G GamerProtect model).
export function coverUntil(deliveredAt: Date): Date {
  return addDays(deliveredAt, COVER_DAYS);
}

// --- Transition guard -------------------------------------------------
// Actions a deal can take, with deadline checks. `now` defaults to now.
// Auto-refund is due when the delivery deadline passed and the seller
// never delivered (step still paid/delivering).

export type EscrowAction =
  | "deliver"
  | "confirm"
  | "dispute"
  | "cancel"
  | "payout";

export interface EscrowTransitionContext {
  now?: Date;
  deliveryDeadlineAt?: Date | null;
  confirmDeadlineAt?: Date | null;
  youtubeHoldUntilAt?: Date | null;
  deliveredAt?: Date | null;
  disputeOpen?: boolean;
}

export function isAutoRefundDue(
  step: EscrowStep,
  deliveryDeadlineAt: Date | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!deliveryDeadlineAt) return false;
  if (step !== "paid" && step !== "delivering") return false;
  return now.getTime() > deliveryDeadlineAt.getTime();
}

export function canTransition(
  step: EscrowStep,
  action: EscrowAction,
  ctx: EscrowTransitionContext = {},
): { ok: boolean; reason?: string } {
  const now = ctx.now ?? new Date();
  if (step === "paid_out") {
    return { ok: false, reason: "escrow_already_paid_out" };
  }
  switch (action) {
    case "deliver": {
      if (step !== "paid" && step !== "delivering") {
        return { ok: false, reason: "cannot_deliver_from_step" };
      }
      if (ctx.disputeOpen) return { ok: false, reason: "dispute_open" };
      if (
        ctx.deliveryDeadlineAt &&
        now.getTime() > ctx.deliveryDeadlineAt.getTime()
      ) {
        return { ok: false, reason: "delivery_deadline_passed" };
      }
      return { ok: true };
    }
    case "confirm": {
      if (step !== "confirming") {
        return { ok: false, reason: "cannot_confirm_from_step" };
      }
      if (ctx.disputeOpen) return { ok: false, reason: "dispute_open" };
      if (
        ctx.confirmDeadlineAt &&
        now.getTime() > ctx.confirmDeadlineAt.getTime()
      ) {
        return { ok: false, reason: "confirm_deadline_passed" };
      }
      return { ok: true };
    }
    case "dispute": {
      if (step !== "paid" && step !== "delivering" && step !== "confirming") {
        return { ok: false, reason: "cannot_dispute_from_step" };
      }
      if (ctx.disputeOpen) return { ok: false, reason: "dispute_already_open" };
      return { ok: true };
    }
    case "cancel": {
      // Manual/support cancel (refund path). Only while funds are still
      // locked pre-confirmation; never after safety review / payout.
      if (step !== "paid" && step !== "delivering" && step !== "confirming") {
        return { ok: false, reason: "cannot_cancel_from_step" };
      }
      return { ok: true };
    }
    case "payout": {
      if (step !== "safety_review") {
        return { ok: false, reason: "cannot_payout_from_step" };
      }
      if (
        ctx.youtubeHoldUntilAt &&
        now.getTime() < ctx.youtubeHoldUntilAt.getTime()
      ) {
        return { ok: false, reason: "youtube_hold_active" };
      }
      return { ok: true };
    }
  }
}
