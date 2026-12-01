// PrismaClient global singleton (CONTRACTS.md §3).
// Prevents exhausting DB connections on hot reload in dev.
//
// 2026-12-01: the client now runs through the Node `pg` driver adapter
// (PrismaPg) when DATABASE_URL is set. The Rust query engine cannot open
// outbound TCP from the Hostinger server (proven P1001 to Neon and to
// example.com:443), while Node `pg` connects fine — so all queries go
// through the adapter and the query-engine binary is never spawned.
// When DATABASE_URL is absent the plain client is built exactly as before,
// and getPrisma() (src/lib/db.ts) still returns null so pages render their
// empty states instead of attempting a query.
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const url = process.env.DATABASE_URL?.trim();
  if (url) {
    const pool = new Pool({ connectionString: url, max: 5 });
    return new PrismaClient({ adapter: new PrismaPg(pool) });
  }
  return new PrismaClient();
}

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
