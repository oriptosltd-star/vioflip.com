// POST /api/v1/orders/[id]/deliver — seller submits the handover.
// Encrypts the payload into the Handover row (never logged, never put in
// chat), sets deliveredAt, escrowStep=confirming,
// confirmDeadlineAt = now + 3d, youtubeHoldUntilAt = delivered + 7d for
// YouTube listings. Deadlines via Module 3's src/lib/escrow.ts helpers.

import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../lib/prisma";
import {
  currentUser,
  err,
  ok,
  readJson,
  zodErr,
} from "../../../../../../lib/http";
import { confirmDeadline, youtubeHoldUntil } from "../../../../../../lib/escrow";
import { encryptHandover } from "../../../../../../lib/crypto";
import { notify } from "../../../../../../lib/notify";

const deliverSchema = z.object({
  handoverType: z.enum(["login", "admin_invite", "owner_transfer"]),
  payload: z.string().min(1).max(10000),
  proofScreenshots: z.array(z.string().url()).max(10).optional().default([]),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { listing: { select: { platform: true } } },
  });
  if (!order) return err("not_found", "Order not found", 404);
  if (order.sellerId !== user.id) {
    return err("forbidden", "Only the seller can deliver", 403);
  }
  if (order.deliveredAt) {
    return err("conflict", "Order already delivered", 409);
  }
  if (order.disputeStatus !== "none" || order.status === "disputed") {
    return err("conflict", "Order is disputed", 409);
  }
  if (!["escrow_paid", "delivering"].includes(order.status)) {
    return err("conflict", `Cannot deliver while order is ${order.status}`, 409);
  }

  const json = await readJson(req);
  if (json === null) return err("validation", "Invalid JSON body", 400);
  const parsed = deliverSchema.safeParse(json);
  if (!parsed.success) return zodErr(parsed.error);

  let encrypted: string;
  try {
    encrypted = encryptHandover(parsed.data.payload);
  } catch {
    return err(
      "config_error",
      "Handover encryption is not configured (HANDOVER_ENCRYPTION_KEY)",
      500,
    );
  }

  const deliveredAt = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    await tx.handover.create({
      data: {
        orderId: id,
        payloadEncrypted: encrypted,
        handoverType: parsed.data.handoverType,
        proofScreenshots: parsed.data.proofScreenshots,
        deliveredAt,
      },
    });
    return tx.order.update({
      where: { id },
      data: {
        deliveredAt,
        escrowStep: "confirming",
        status: "awaiting_confirmation",
        confirmDeadlineAt: confirmDeadline(deliveredAt),
        youtubeHoldUntilAt:
          order.listing.platform.toLowerCase() === "youtube"
            ? youtubeHoldUntil(deliveredAt)
            : null,
      },
    });
  });

  await notify(order.buyerId, "order", "Seller delivered — check it", "order", id).catch(
    () => undefined,
  );
  return ok({ data: updated });
}
