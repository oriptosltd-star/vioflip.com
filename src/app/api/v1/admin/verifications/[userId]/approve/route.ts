// POST /api/v1/admin/verifications/[userId]/approve
// Admin-only: approve a manually reviewed ID verification (Didit REVIEW /
// flagged cases). Sets idVerificationStatus=approved, idVerified=true,
// diditStatus=approved, diditVerifiedAt=now; writes an AuditLog row
// (AuditLog added by Module 2 schema) and notifies the user.

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "../../../../../../../lib/auth";
import { prisma } from "../../../../../../../lib/prisma";

function err(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

const BodySchema = z.object({ note: z.string().max(500).optional() });

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    return err("forbidden", "Admin access required", 403);
  }
  const { userId } = await params;
  const parsed = BodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return err("invalid_body", parsed.error.issues[0]?.message ?? "Invalid body", 400);
  }

  const user = (await prisma.user.findUnique({ where: { id: userId } })) as any;
  if (!user) return err("not_found", "User not found", 404);

  await prisma.user.update({
    where: { id: userId },
    data: {
      idVerificationStatus: "approved",
      idVerified: true,
      diditStatus: "approved",
      diditVerifiedAt: new Date(),
    } as any,
  });

  // AuditLog added by Module 2 schema.
  await (prisma as any).auditLog.create({
    data: {
      actorId: admin.id,
      action: "kyc.approve",
      targetType: "User",
      targetId: userId,
      meta: { note: parsed.data.note ?? null, via: "admin_review" },
    },
  });

  await prisma.notification.create({
    data: {
      userId,
      type: "kyc",
      title: "ID verified",
      refType: "verification",
      refId: userId,
    },
  });

  return NextResponse.json({ id: userId, idVerificationStatus: "approved", idVerified: true });
}
