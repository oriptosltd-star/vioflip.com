// GET /api/v1/me/integrations — merchant integration options + status.
// Never returns full keys — only masked status (hasKeys).
// Source: docs/api-data-model.md §3.6, docs/escrow-payments.md.
import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { requireUser } from "../../../../../lib/auth";
import { errorJson } from "../../../../../lib/wallet";
import { listPaymentMethods } from "../../../../../lib/payments/index";

export async function GET() {
  try {
    await requireUser();
    const methods = await listPaymentMethods();
    // Stored integration records (SiteSetting added by Module 2 — cast).
    let stored: Record<string, { hasKeys: boolean }> = {};
    try {
      const rows = await (prisma as any).siteSetting.findMany({
        where: { key: { startsWith: "integration:" } },
      });
      for (const row of rows as { key: string; value: string }[]) {
        const m = row.key.match(/^integration:([a-z_]+)$/);
        if (!m) continue;
        try {
          const parsed = JSON.parse(row.value) as { keys?: Record<string, string> };
          stored[m[1]] = { hasKeys: Boolean(parsed.keys && Object.keys(parsed.keys).length > 0) };
        } catch {
          stored[m[1]] = { hasKeys: false };
        }
      }
    } catch {
      // SiteSetting not available yet (Module 2) — env-only status.
    }
    return NextResponse.json({
      data: methods.map((m) => ({
        id: m.id,
        label: m.label,
        enabled: m.enabled,
        status: m.status,
        currency: m.currency,
        hasKeys: stored[m.id]?.hasKeys ?? false,
      })),
    });
  } catch (e) {
    if (e instanceof Error && e.message === "unauthorized") {
      return errorJson("unauthorized", "Sign in required.", 401);
    }
    return errorJson("internal", "Could not load integrations.", 500);
  }
}
