// GET /api/v1/admin/verifications?status=pending&page&limit
// Admin-only manual review queue: users whose Didit result is pending or
// flagged for review (diditStatus=review), plus approved/rejected history.
// ?status=pending (default) | review | approved | rejected | all

import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../../../lib/auth";
import { prisma } from "../../../../../lib/prisma";

function err(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return err("forbidden", "Admin access required", 403);
  }

  const params = req.nextUrl.searchParams;
  const status = params.get("status") ?? "pending";
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number(params.get("limit") ?? 20) || 20),
  );

  // diditStatus / diditSessionId / diditVerifiedAt added by Module 2 schema.
  let where: Record<string, any> = {};
  if (status === "pending") {
    where = {
      OR: [
        { idVerificationStatus: "pending" },
        { diditStatus: "review" },
      ],
    };
  } else if (status === "review") {
    where = { diditStatus: "review" };
  } else if (["approved", "rejected"].includes(status)) {
    where = { idVerificationStatus: status };
  } else if (status !== "all") {
    return err("invalid_status", "status must be pending|review|approved|rejected|all", 400);
  }

  const [total, users] = await Promise.all([
    (prisma as any).user.count({ where }),
    (prisma as any).user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        idVerified: true,
        idVerificationStatus: true,
        diditStatus: true,
        diditSessionId: true,
        diditVerifiedAt: true,
        createdAt: true,
      },
    }),
  ]);

  return NextResponse.json({ data: users, page, limit, total });
}
