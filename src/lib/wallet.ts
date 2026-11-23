// Wallet ledger. Source: docs/api-data-model.md §2.5/§6, CONTRACTS.md §3.
// Money is a ledger, not a single balance: every WalletTransaction row
// (escrow_hold → escrow_release / refund) must reconcile to
// User.walletBalanceCents. Every change runs in a Prisma $transaction and
// writes balanceAfterCents. The balance is NEVER allowed to go negative.

import { prisma } from "./prisma";
import { Prisma } from "@prisma/client";
import type { PrismaClient, WalletTransaction } from "@prisma/client";
import { matchDeposit } from "./payments/usdt";
import type { PendingDeposit } from "./payments/usdt";

export type WalletTxType =
  | "topup"
  | "escrow_hold"
  | "escrow_release"
  | "payout"
  | "withdraw"
  | "refund"
  | "fee";

export type WalletTxStatus = "pending" | "completed" | "failed";
export type WalletMethod = string; // usdt_bep20 | stripe | paypal | easypaisa | asaanpay | bank_transfer | local

export interface WalletOpOptions {
  status?: WalletTxStatus;
  orderId?: string;
  txid?: string;
}

type TxClient = Prisma.TransactionClient | PrismaClient;

// Shared error shape for API routes: { error: { code, message } }.
export function errorJson(code: string, message: string, status = 400) {
  return Response.json({ error: { code, message } }, { status });
}

async function applyChange(
  t: TxClient,
  userId: string,
  amountCents: number, // signed: + credit, − debit
  type: WalletTxType,
  method: WalletMethod,
  meta: Record<string, unknown> | undefined,
  opts: WalletOpOptions,
): Promise<WalletTransaction> {
  const user = await t.user.findUnique({
    where: { id: userId },
    select: { walletBalanceCents: true },
  });
  if (!user) throw new Error("user_not_found");
  const balanceAfter = user.walletBalanceCents + amountCents;
  if (balanceAfter < 0) throw new Error("insufficient_balance");
  await t.user.update({
    where: { id: userId },
    data: { walletBalanceCents: balanceAfter },
  });
  return t.walletTransaction.create({
    data: {
      userId,
      orderId: opts.orderId ?? null,
      type,
      amountCents,
      balanceAfterCents: balanceAfter,
      method,
      txid: opts.txid ?? null,
      status: opts.status ?? "completed",
      meta: meta ? (meta as Prisma.InputJsonValue) : Prisma.JsonNull,
    },
  });
}

// Run `fn` inside a transaction, or reuse the caller's transaction client
// when one is passed (so a buy can hold escrow + create the order atomically).
async function withTx<T>(
  tx: TxClient | undefined,
  fn: (t: TxClient) => Promise<T>,
): Promise<T> {
  if (tx) return fn(tx);
  return prisma.$transaction(async (t: Prisma.TransactionClient) => fn(t));
}

export async function creditWallet(
  userId: string,
  amountCents: number,
  type: WalletTxType,
  method: WalletMethod,
  meta?: Record<string, unknown>,
  tx?: TxClient,
  opts: WalletOpOptions = {},
): Promise<WalletTransaction> {
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new Error("invalid_amount");
  }
  return withTx(tx, (t) =>
    applyChange(t, userId, amountCents, type, method, meta, opts),
  );
}

export async function debitWallet(
  userId: string,
  amountCents: number,
  type: WalletTxType,
  method: WalletMethod,
  meta?: Record<string, unknown>,
  tx?: TxClient,
  opts: WalletOpOptions = {},
): Promise<WalletTransaction> {
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new Error("invalid_amount");
  }
  return withTx(tx, (t) =>
    applyChange(t, userId, -amountCents, type, method, meta, opts),
  );
}

// Escrow helpers (wrappers with the right type + direction).

export async function holdForEscrow(
  userId: string,
  amountCents: number,
  orderId: string,
  method: WalletMethod,
  tx?: TxClient,
): Promise<WalletTransaction> {
  return debitWallet(userId, amountCents, "escrow_hold", method, undefined, tx, {
    orderId,
  });
}

export async function releaseEscrow(
  sellerId: string,
  amountCents: number,
  orderId: string,
  method: WalletMethod,
  tx?: TxClient,
): Promise<WalletTransaction> {
  return creditWallet(sellerId, amountCents, "escrow_release", method, undefined, tx, {
    orderId,
  });
}

export async function refundEscrow(
  buyerId: string,
  amountCents: number,
  orderId: string,
  method: WalletMethod,
  tx?: TxClient,
): Promise<WalletTransaction> {
  return creditWallet(buyerId, amountCents, "refund", method, undefined, tx, {
    orderId,
  });
}

// --- Top-ups ------------------------------------------------------------

// Record a pending USDT top-up: the user was shown a deposit address +
// exact amount; the watcher credits it once the exact amount arrives.
export async function recordPendingTopup(
  userId: string,
  amountCents: number,
  exactAmountCents: number,
  address: string,
): Promise<WalletTransaction> {
  return prisma.walletTransaction.create({
    data: {
      userId,
      type: "topup",
      amountCents: exactAmountCents,
      balanceAfterCents: 0, // pending: balance unchanged until credited
      method: "usdt_bep20",
      status: "pending",
      meta: {
        depositAddress: address,
        network: "BEP20",
        requestedAmountCents: amountCents,
        exactAmountCents,
      },
    },
  });
}

// Credit an incoming top-up exactly once per txid. Idempotent: if a
// completed top-up already carries this txid, it is returned unchanged and
// nothing is credited again. Matching: txid first, else exact-cent amount
// against pending top-ups (see payments/usdt matchDeposit).
// Returns { credited, transaction } — credited=false when no pending
// top-up matched (caller records it as unmatched/pending_review).
export async function applyIncomingTopup(input: {
  txid?: string;
  amountCents: number;
  method: WalletMethod;
  fromAddress?: string;
}): Promise<{ credited: boolean; transaction: WalletTransaction | null }> {
  const { txid, amountCents, method } = input;
  return prisma.$transaction(async (t: Prisma.TransactionClient) => {
    if (txid) {
      const existing = await t.walletTransaction.findFirst({
        where: { txid, type: "topup", status: "completed" },
      });
      if (existing) return { credited: false, transaction: existing };
    }
    const pending = await t.walletTransaction.findMany({
      where: { type: "topup", status: "pending", method },
      orderBy: { createdAt: "asc" },
    });
    const candidates: PendingDeposit[] = pending.map((p) => ({
      id: p.id,
      userId: p.userId,
      exactAmountCents:
        (p.meta as Record<string, unknown> | null)?.exactAmountCents as number ??
        p.amountCents,
      txid: p.txid,
    }));
    const matched = matchDeposit(candidates, amountCents, txid);
    if (!matched) return { credited: false, transaction: null };
    const row = pending.find((p) => p.id === matched.id)!;
    const user = await t.user.findUnique({
      where: { id: row.userId },
      select: { walletBalanceCents: true },
    });
    if (!user) throw new Error("user_not_found");
    const balanceAfter = user.walletBalanceCents + amountCents;
    await t.user.update({
      where: { id: row.userId },
      data: { walletBalanceCents: balanceAfter },
    });
    const updated = await t.walletTransaction.update({
      where: { id: row.id },
      data: {
        amountCents,
        balanceAfterCents: balanceAfter,
        status: "completed",
        txid: txid ?? row.txid,
        meta: {
          ...((row.meta as Record<string, unknown> | null) ?? {}),
          creditedAmountCents: amountCents,
          fromAddress: input.fromAddress ?? null,
        },
      },
    });
    return { credited: true, transaction: updated };
  });
}

export async function getWalletBalance(userId: string): Promise<number> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { walletBalanceCents: true },
  });
  if (!user) throw new Error("user_not_found");
  return user.walletBalanceCents;
}
