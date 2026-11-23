// GET / PATCH /api/v1/admin/settings — site settings.
// maintenance_mode pauses checkout; timers (delivery/buyer-check/YouTube
// hold/cover days); per-trust-level fee overrides; dispute SLA "24/7".
import { z } from "zod";
import {
  adminOrNull,
  audit,
  errResponse,
  forbidden,
  getAllSettings,
  setSiteSetting,
} from "@/lib/admin";

const FeeKey = z.enum([
  "fee_new_seller_pct",
  "fee_new_buyer_pct",
  "fee_verified_seller_pct",
  "fee_verified_buyer_pct",
  "fee_trusted_seller_pct",
  "fee_trusted_buyer_pct",
  "fee_elite_seller_pct",
  "fee_elite_buyer_pct",
]);

const Body = z
  .object({
    maintenance_mode: z.boolean().optional(),
    delivery_days: z.number().int().min(1).max(30).optional(),
    buyer_check_days: z.number().int().min(1).max(30).optional(),
    youtube_hold_days: z.number().int().min(1).max(30).optional(),
    cover_days: z.number().int().min(1).max(90).optional(),
    dispute_sla: z.string().max(20).optional(),
    fees: z.record(FeeKey, z.number().min(0).max(20)).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export async function GET() {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  return Response.json({ data: await getAllSettings() });
}

export async function PATCH(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errResponse("validation", "Invalid body", 422);

  const updates: Record<string, string> = {};
  const { fees, ...rest } = parsed.data;
  for (const [key, value] of Object.entries(rest)) {
    updates[key] = String(value);
  }
  if (fees) {
    for (const [key, value] of Object.entries(fees)) {
      updates[key] = String(value);
    }
  }

  for (const [key, value] of Object.entries(updates)) {
    await setSiteSetting(key, value);
  }
  await audit("settings.update", admin.id, "siteSetting", undefined, updates);
  return Response.json({ data: await getAllSettings() });
}
