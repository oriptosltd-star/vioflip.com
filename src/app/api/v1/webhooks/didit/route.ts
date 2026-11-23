// POST /api/v1/webhooks/didit — Didit verification webhook.
// Verifies the HMAC signature when DIDIT_WEBHOOK_SECRET is set (see
// src/lib/didit.ts), maps the Didit status to our IdVerificationStatus,
// updates the user, and notifies them. Idempotent on session id: a repeat
// delivery for an already-final status is a no-op (still returns 200).
// Never logs the payload body — it may reference ID documents / selfies.

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import {
  mapDiditStatus,
  parseDiditStatus,
  verifyDiditWebhookSignature,
} from "../../../../../lib/didit";

function err(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature =
    req.headers.get("x-signature-v2") ??
    req.headers.get("x-didit-signature") ??
    req.headers.get("x-signature") ??
    req.headers.get("x-hub-signature-256");
  if (!verifyDiditWebhookSignature(rawBody, signature)) {
    return err("invalid_signature", "Webhook signature verification failed", 401);
  }

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(rawBody) as Record<string, any>;
  } catch {
    return err("invalid_payload", "Webhook body is not valid JSON", 400);
  }

  const sessionId: string | undefined =
    payload.session_id ?? payload.sessionId;
  const vendorUserId: string | undefined =
    payload.vendor_data ?? payload.vendorData ?? payload.user_id;
  const statusRaw =
    payload.status ?? payload.decision?.status ?? payload.verification_status;
  if (!sessionId && !vendorUserId) {
    return err("invalid_payload", "Webhook has no session id or user id", 400);
  }
  const diditStatus = parseDiditStatus(statusRaw);
  const mapped = mapDiditStatus(diditStatus);

  // Find the user by Didit session id first, vendor_data user id second.
  const user = (await prisma.user.findFirst({
    where: sessionId
      ? { diditSessionId: sessionId } // diditSessionId added by Module 2 schema
      : { id: vendorUserId as string },
  })) as any;
  if (!user) {
    // Unknown session/user: acknowledge so Didit stops retrying, log for ops.
    console.warn("[didit] webhook for unknown session/user", {
      sessionId: sessionId ?? null,
    });
    return NextResponse.json({ received: true, matched: false });
  }

  // Idempotency: already at the final mapped status — nothing to do.
  const alreadyFinal =
    user.idVerificationStatus === mapped &&
    (mapped !== "approved" || user.idVerified) &&
    user.diditStatus === diditStatus;
  if (alreadyFinal) {
    return NextResponse.json({ received: true, matched: true, deduped: true });
  }

  const update: Record<string, any> = {
    diditStatus,
    idVerificationStatus: mapped,
  };
  if (mapped === "approved") {
    update.idVerified = true;
    update.diditVerifiedAt = new Date();
  } else if (mapped === "rejected") {
    update.idVerified = false;
  }
  await prisma.user.update({ where: { id: user.id }, data: update as any });

  const title =
    mapped === "approved"
      ? "ID verified"
      : mapped === "rejected"
        ? "ID verification rejected"
        : "ID verification under review";
  await prisma.notification.create({
    data: {
      userId: user.id,
      type: "kyc",
      title,
      refType: "verification",
      refId: user.id,
    },
  });

  return NextResponse.json({ received: true, matched: true, status: mapped });
}
