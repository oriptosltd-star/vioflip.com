// Thin wrapper over Module 2's src/lib/prisma.ts singleton (CONTRACTS §3).
// Pages call getPrisma() so they degrade to empty states (null) instead of
// crashing when the client cannot be used. PrismaClient construction does
// not throw without DATABASE_URL (verified); queries fail and are caught
// by each page's try/catch.
import { prisma } from "./prisma";
import type { PrismaClient } from "@prisma/client";

export function getPrisma(): PrismaClient | null {
  try {
    return prisma;
  } catch {
    return null;
  }
}
