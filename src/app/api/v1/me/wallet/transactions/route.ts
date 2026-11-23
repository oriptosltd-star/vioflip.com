// GET /api/v1/me/wallet/transactions — paginated wallet history.
// Source: docs/api-data-model.md §3.6. Pagination per CONTRACTS §0:
// ?page&limit (default 20, max 100).
import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { requireUser } from "../../../../../../lib/auth";
import { errorJson } from "../../../../../../lib/wallet";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get("limit") ?? 20) || 20),
    );
    const [rows, total] = await Promise.all([
      prisma.walletTransaction.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.walletTransaction.count({ where: { userId: user.id } }),
    ]);
    return NextResponse.json({ data: rows, page, limit, total });
  } catch (e) {
    if (e instanceof Error && e.message === "unauthorized") {
      return errorJson("unauthorized", "Sign in required.", 401);
    }
    return errorJson("internal", "Could not load transactions.", 500);
  }
}
