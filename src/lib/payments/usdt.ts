// USDT (BEP20) deposits — primary wallet rail. Source: docs/escrow-payments.md,
// docs/api-data-model.md §2.5.
// 1 USDT = $1. User sends exactly the shown amount to the platform address;
// the extra cents (1–99) are the payment ID, derived deterministically from
// userId + amount so each deposit is unique. No live chain RPC in v1: the
// deposit watcher matches on the exact-cent amount, and a pasted TXID is
// credited after a manual safety wait.

export const USDT_NETWORK = "BEP20";
export const USDT_SYMBOL = "USDT";
export const MIN_TOPUP_CENTS = 100; // $1
export const MAX_TOPUP_CENTS = 1_000_000_000; // $10,000,000 sanity cap

export function platformDepositAddress(): string | null {
  const addr = process.env.USDT_BEP20_WALLET_ADDRESS?.trim();
  return addr ? addr : null;
}

export function isUsdtConfigured(): boolean {
  return platformDepositAddress() !== null;
}

// FNV-1a 32-bit hash — deterministic, no crypto needed for a payment ID.
export function hashPaymentId(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

// Unique cents in 1..99 derived from userId + amount, so two users topping
// up the same dollar amount get different exact amounts.
export function uniqueCentsFor(userId: string, amountCents: number): number {
  return (hashPaymentId(`${userId}:${amountCents}`) % 99) + 1;
}

export function exactDepositAmountCents(
  userId: string,
  amountCents: number,
): number {
  return amountCents + uniqueCentsFor(userId, amountCents);
}

export function depositAddressFor(
  userId: string,
  amountCents: number,
): { address: string; exactAmountCents: number } {
  const address = platformDepositAddress();
  if (!address) {
    throw new Error("usdt_not_configured");
  }
  return { address, exactAmountCents: exactDepositAmountCents(userId, amountCents) };
}

// Basic BEP20 (EVM) address shape check. Not a checksum validation.
export function isValidBep20Address(address: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(address.trim());
}

// --- TXID fallback ------------------------------------------------------
// v1: no live chain RPC. A pasted TXID is recorded for manual safety-wait
// credit by the team — it is NOT auto-credited.
export type TxidVerification = {
  status: "pending_review";
  txid: string;
  message: string;
};

export function verifyTxid(txid: string): TxidVerification {
  return {
    status: "pending_review",
    txid: txid.trim(),
    message:
      "TXID recorded for manual review. Credit is applied after the safety wait, once the team confirms the transaction on-chain.",
  };
}

// --- Deposit watcher (pure matching) ------------------------------------
// The watcher loads pending top-ups (WalletTransaction: type=topup,
// status=pending, method=usdt_bep20, ordered oldest first) and calls this
// with an incoming on-chain amount. Matching:
//  1. txid match wins (a TXID already seen), else
//  2. exact-cent amount match (the payment-ID cents), oldest first.
// Returns the matched pending top-up, or null when nothing matches — the
// watcher then records the payment as unmatched/pending_review instead of
// crediting anything.
export interface PendingDeposit {
  id: string;
  userId: string;
  exactAmountCents: number;
  txid?: string | null;
}

export function matchDeposit(
  pending: PendingDeposit[],
  amountCents: number,
  txid?: string,
): PendingDeposit | null {
  if (txid) {
    const byTxid = pending.find((p) => p.txid && p.txid === txid);
    if (byTxid) return byTxid;
  }
  return pending.find((p) => p.exactAmountCents === amountCents) ?? null;
}
