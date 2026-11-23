// POST /api/v1/webhooks/usdt — deposit watcher endpoint.
// Called by the (external) deposit watcher when USDT arrives on the
// platform BEP20 address. No provider signature exists for this internal
// endpoint — restrict it by network/IP at the edge; see report.
// Credits the wallet exactly once per txid (idempotent via
// applyIncomingTopup). Never crashes on unknown payloads: unparseable or
// unmatched bodies return 200 { ok: true, credited: false }.
import { NextResponse } from "next/server";
import { z } from "zod";
import { applyIncomingTopup } from "../../../../../lib/wallet";

const bodySchema = z.object({
  txid: z.string().trim().min(10).max(128),
  amountCents: z.number().int().positive(),
  fromAddress: z.string().optional(),
  toAddress: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ ok: true, credited: false, reason: "ignored" });
    }
    const { txid, amountCents, fromAddress } = parsed.data;
    const result = await applyIncomingTopup({
      txid,
      amountCents,
      method: "usdt_bep20",
      fromAddress,
    });
    return NextResponse.json({
      ok: true,
      credited: result.credited,
      transactionId: result.transaction?.id ?? null,
    });
  } catch {
    return NextResponse.json({ ok: true, credited: false, reason: "ignored" });
  }
}
