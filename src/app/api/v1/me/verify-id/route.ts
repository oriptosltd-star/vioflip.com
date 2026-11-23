// POST /api/v1/me/verify-id — start Didit KYC for the logged-in user.
// Creates a Didit session, stores diditSessionId, sets
// idVerificationStatus=pending, returns the Didit hosted URL.
// 503 kyc_not_configured when DIDIT_API_KEY / DIDIT_WORKFLOW_ID are unset.

import { NextResponse } from "next/server";
import { requireUser } from "../../../../../lib/auth";
import { prisma } from "../../../../../lib/prisma";
import { createDiditSession } from "../../../../../lib/didit";

function err(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST() {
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
  if (dbUser.idVerificationStatus === "approved" && dbUser.idVerified) {
    return err("already_verified", "ID already verified", 409);
  }

  let session;
  try {
    session = await createDiditSession(user.id);
  } catch (e) {
    console.error("[didit] session creation failed:", (e as Error).message);
    return err("kyc_failed", "Could not start verification. Try again.", 502);
  }
  if ("configured" in session) {
    // Only DiditNotConfigured carries `configured`; this narrows the type.
    return err(
      "kyc_not_configured",
      "ID verification is not configured yet. Contact support.",
      503,
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      // diditSessionId / diditStatus / kycProvider added by Module 2 schema.
      diditSessionId: session.sessionId,
      diditStatus: "pending",
      kycProvider: "didit",
      idVerificationStatus: "pending",
    } as any,
  });

  return NextResponse.json({
    sessionId: session.sessionId,
    url: session.url,
    status: "pending",
  });
}
