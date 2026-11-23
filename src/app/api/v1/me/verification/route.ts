// GET /api/v1/me/verification — current verification status for the
// logged-in user, plus what is needed next. When a Didit session is still
// pending/review, the live Didit status is fetched best-effort (read-only;
// the webhook is the source of truth for status changes).

import { NextResponse } from "next/server";
import { requireUser } from "../../../../../lib/auth";
import { prisma } from "../../../../../lib/prisma";
import {
  getDiditSessionStatus,
  isDiditConfigured,
  mapDiditStatus,
} from "../../../../../lib/didit";

function err(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

const NEXT_STEP: Record<string, string> = {
  none: "start_verification",
  pending: "complete_didit_flow",
  approved: "verified",
  rejected: "retry_verification",
};

export async function GET() {
  let user;
  try {
    user = await requireUser();
  } catch {
    return err("unauthorized", "Sign in required", 401);
  }

  const dbUser = (await prisma.user.findUnique({
    where: { id: user.id },
  })) as any;
  if (!dbUser) return err("not_found", "User not found", 404);

  const status = (dbUser.idVerificationStatus ?? "none") as string;
  let diditLiveStatus: string | null = null;
  if (
    dbUser.diditSessionId &&
    (dbUser.diditStatus === "pending" || dbUser.diditStatus === "review") &&
    isDiditConfigured()
  ) {
    try {
      diditLiveStatus = await getDiditSessionStatus(dbUser.diditSessionId);
    } catch (e) {
      // Best-effort only; stored status + webhook remain authoritative.
      console.warn(
        "[didit] live status lookup failed:",
        (e as Error).message,
      );
    }
  }

  return NextResponse.json({
    idVerified: Boolean(dbUser.idVerified),
    idVerificationStatus: status,
    diditStatus: (dbUser.diditStatus ?? "none") as string,
    diditLiveStatus,
    diditMappedStatus: diditLiveStatus
      ? mapDiditStatus(diditLiveStatus as any)
      : null,
    diditVerifiedAt: dbUser.diditVerifiedAt ?? null,
    kycProvider: (dbUser.kycProvider ?? "didit") as string,
    diditConfigured: isDiditConfigured(),
    nextStep: NEXT_STEP[status] ?? "start_verification",
  });
}
