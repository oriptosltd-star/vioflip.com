// Admin helpers. Module 5 (Admin panel).
// Auth/session + Prisma client are owned by Module 2 (src/lib/auth.ts,
// src/lib/prisma.ts) — imported here, listed as an integration point until
// Module 2 lands. New models (PromoCode, Banner, SupportTicket, Report,
// SiteSetting, AuditLog) are accessed via `(prisma as any)` casts per
// CONTRACTS §5 until Module 2 extends the schema and regenerates the client.

import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { requireAdmin as requireAdminSession } from "./auth";

export type AdminUser = { id: string; role: string; email: string };

export async function requireAdmin(): Promise<AdminUser> {
  return requireAdminSession();
}

/** Route-handler guard: returns the admin or null (caller returns 403). */
export async function adminOrNull(): Promise<AdminUser | null> {
  try {
    const admin = await requireAdminSession();
    if (admin.role !== "admin" && admin.role !== "support") return null;
    return admin;
  } catch {
    return null;
  }
}

export function errResponse(code: string, message: string, status = 400) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function forbidden() {
  return errResponse("forbidden", "Admin only", 403);
}

export function notFound(what = "Not found") {
  return errResponse("not_found", what, 404);
}

export function parsePagination(searchParams: URLSearchParams) {
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number(searchParams.get("limit") ?? "20") || 20),
  );
  return { page, limit, skip: (page - 1) * limit };
}

export function paged<T>(data: T[], total: number, page: number, limit: number) {
  return NextResponse.json({ data, page, limit, total });
}

/** Write an AuditLog row. `auditLog` model added by Module 2 schema. */
export async function audit(
  action: string,
  actorId: string | null,
  targetType?: string,
  targetId?: string,
  meta?: Record<string, unknown>,
): Promise<void> {
  try {
    await (prisma as any).auditLog.create({
      data: {
        action,
        actorId,
        targetType: targetType ?? null,
        targetId: targetId ?? null,
        meta: meta ?? undefined,
      },
    });
  } catch {
    // Audit must never break the admin action itself.
  }
}

// ---------------------------------------------------------------------------
// Site settings (SiteSetting model added by Module 2 schema).
// Values are stored as strings; helpers parse/serialise JSON for objects.
// ---------------------------------------------------------------------------

export const SETTING_DEFAULTS: Record<string, string> = {
  maintenance_mode: "false",
  delivery_days: "3",
  buyer_check_days: "3",
  youtube_hold_days: "7",
  cover_days: "14",
  dispute_sla: "24/7",
  fee_new_seller_pct: "5",
  fee_new_buyer_pct: "4",
  fee_verified_seller_pct: "4",
  fee_verified_buyer_pct: "4",
  fee_trusted_seller_pct: "3.5",
  fee_trusted_buyer_pct: "3.5",
  fee_elite_seller_pct: "3",
  fee_elite_buyer_pct: "3",
};

export async function getSiteSetting(
  key: string,
  fallback: string,
): Promise<string> {
  const row = await (prisma as any).siteSetting.findUnique({
    where: { key },
  });
  return row ? String(row.value) : fallback;
}

export async function setSiteSetting(key: string, value: string): Promise<void> {
  await (prisma as any).siteSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const rows: { key: string; value: string }[] =
    await (prisma as any).siteSetting.findMany();
  const out: Record<string, string> = { ...SETTING_DEFAULTS };
  for (const row of rows) out[row.key] = String(row.value);
  return out;
}

export function isMaintenanceMode(settings: Record<string, string>): boolean {
  return settings.maintenance_mode === "true";
}

export { prisma };
