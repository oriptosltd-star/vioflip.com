// PATCH /api/v1/me/integrations/[method] — admin only.
// Enable/disable a method and store its provider keys. Keys are stored in
// SiteSetting (Module 2 model) as JSON and are NEVER returned in full —
// responses carry only masked status (hasKeys). At-rest encryption of
// stored keys is a follow-up once Module 6's crypto helper lands (see
// report); do not paste real keys anywhere else.
// Source: docs/api-data-model.md §3.6.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../lib/prisma";
import { requireUser } from "../../../../../../lib/auth";
import { errorJson } from "../../../../../../lib/wallet";

const METHODS = [
  "usdt_bep20",
  "stripe",
  "paypal",
  "easypaisa",
  "asaanpay",
  "bank_transfer",
] as const;

const bodySchema = z.object({
  enabled: z.boolean().optional(),
  keys: z.record(z.string(), z.string().min(1)).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ method: string }> },
) {
  try {
    const user = await requireUser();
    if (user.role !== "admin") {
      return errorJson("forbidden", "Admin only.", 403);
    }
    const { method } = await params;
    if (!(METHODS as readonly string[]).includes(method)) {
      return errorJson("invalid_method", "Unknown payment method.", 404);
    }
    const body = bodySchema.safeParse(await req.json());
    if (!body.success) {
      return errorJson("invalid_body", "enabled and/or keys are required.", 422);
    }
    const { enabled, keys } = body.data;

    // Added by Module 2 schema — cast until the Prisma client is regenerated.
    const key = `integration:${method}`;
    const existing = await (prisma as any).siteSetting.findUnique({ where: { key } });
    const prev = existing
      ? (JSON.parse(existing.value as string) as { enabled?: boolean; keys?: Record<string, string> })
      : {};
    const next = {
      enabled: enabled ?? prev.enabled ?? false,
      // New keys replace stored keys; omitting keys keeps the stored ones.
      keys: keys ?? prev.keys ?? {},
      updatedBy: user.id,
      updatedAt: new Date().toISOString(),
    };
    await (prisma as any).siteSetting.upsert({
      where: { key },
      create: { key, value: JSON.stringify(next) },
      update: { value: JSON.stringify(next) },
    });
    // Keep the payment-methods list in sync (read by listPaymentMethods).
    await (prisma as any).siteSetting.upsert({
      where: { key: `payment:${method}:enabled` },
      create: { key: `payment:${method}:enabled`, value: String(next.enabled) },
      update: { value: String(next.enabled) },
    });
    return NextResponse.json({
      id: method,
      enabled: next.enabled,
      hasKeys: Object.keys(next.keys).length > 0,
    });
  } catch (e) {
    if (e instanceof Error && e.message === "unauthorized") {
      return errorJson("unauthorized", "Sign in required.", 401);
    }
    return errorJson("internal", "Could not update integration.", 500);
  }
}
