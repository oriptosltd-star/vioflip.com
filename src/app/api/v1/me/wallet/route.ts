// GET /api/v1/me/wallet — balance + recent transactions.
// Source: docs/api-data-model.md §3.6.
import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { requireUser } from "../../../../../lib/auth";
import { errorJson } from "../../../../../lib/wallet";

export async function GET() {
  try {
    const user = await requireUser();
    const [dbUser, recent] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: { walletBalanceCents: true },
      }),
      prisma.walletTransaction.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);
    if (!dbUser) return errorJson("user_not_found", "User not found.", 404);
    return NextResponse.json({
      balanceCents: dbUser.walletBalanceCents,
      transactions: recent,
    });
  } catch (e) {
    if (e instanceof Error && e.message === "unauthorized") {
      return errorJson("unauthorized", "Sign in required.", 401);
    }
    return errorJson("internal", "Could not load wallet.", 500);
  }
}
