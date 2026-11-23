// Shared API-route helpers for Module 6 routes.
// Error shape + pagination follow CONTRACTS.md §0.
// NOTE: src/lib/auth.ts (requireUser) is owned by Module 2 and does not
// exist yet — currentUser() treats a throw from it as "not signed in".

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "./auth";

export interface SessionUser {
  id: string;
  role: string;
  email: string;
}

export function err(code: string, message: string, status = 400) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function zodErr(e: z.ZodError) {
  return err(
    "validation",
    e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    422,
  );
}

/** Signed-in user, or null when there is no session. */
export async function currentUser(): Promise<SessionUser | null> {
  try {
    return await requireUser();
  } catch {
    return null;
  }
}

export function isStaff(user: SessionUser): boolean {
  return user.role === "admin" || user.role === "support";
}

/** Only the chat's buyer/seller, or admin/support, may read a chat. */
export function canAccessChat(
  user: SessionUser,
  chat: { buyerId: string; sellerId: string },
): boolean {
  return (
    isStaff(user) || chat.buyerId === user.id || chat.sellerId === user.id
  );
}

export function pageParams(req: NextRequest): { page: number; limit: number } {
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number(req.nextUrl.searchParams.get("limit") ?? 20) || 20),
  );
  return { page, limit };
}

export function pageResponse<T>(
  data: T[],
  page: number,
  limit: number,
  total: number,
) {
  return NextResponse.json({ data, page, limit, total });
}

/** Parses a JSON body; returns null on invalid JSON. */
export async function readJson(req: NextRequest): Promise<unknown | null> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}
