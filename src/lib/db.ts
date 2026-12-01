// Thin wrapper over Module 2's src/lib/prisma.ts singleton (CONTRACTS §3).
// Pages call getPrisma() so they degrade to empty states (null) instead of
// crashing when the client cannot be used.
//
// 2026-12-01 (production hardening): getPrisma() now returns null when no
// DATABASE_URL is configured. Previously it always returned a live client,
// so every DB-backed page attempted Prisma queries that spawn the query
// engine — under the host's process limits that spawn can stall (EAGAIN)
// and hang the page until the proxy times out (504). With no DB configured
// no query is ever attempted: pages render their empty state instantly.
// withDbTimeout() is the second layer: even with a DB configured, a hung
// query engine can never stall a page past the timeout.
import { prisma } from "./prisma";
import type { PrismaClient } from "@prisma/client";

export function getPrisma(): PrismaClient | null {
  try {
    if (!process.env.DATABASE_URL?.trim()) return null;
    return prisma;
  } catch {
    return null;
  }
}

/** Race a DB promise against a timeout. Returns null on timeout or error. */
export async function withDbTimeout<T>(
  promise: Promise<T>,
  ms = 8000
): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), ms);
      }),
    ]);
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
