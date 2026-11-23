// POST /api/v1/chats/[id]/offer — seller sends a custom offer in chat.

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
import { notify } from "../../../../../../lib/notify";

const offerSchema = z.object({
  amountCents: z.number().int().positive().max(100_000_000),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const chat = await prisma.chat.findUnique({ where: { id } });
  if (!chat) return err("not_found", "Chat not found", 404);
  if (chat.sellerId !== user.id) {
    return err("forbidden", "Only the seller can send an offer", 403);
  }
  if (chat.customOfferStatus === "pending") {
    return err("conflict", "An offer is already pending", 409);
  }

  const json = await readJson(req);
  if (json === null) return err("validation", "Invalid JSON body", 400);
  const parsed = offerSchema.safeParse(json);
  if (!parsed.success) return zodErr(parsed.error);

  const updated = await prisma.$transaction(async (tx) => {
    const c = await tx.chat.update({
      where: { id },
      data: {
        customOfferCents: parsed.data.amountCents,
        customOfferStatus: "pending",
      },
    });
    await tx.chatMessage.create({
      data: {
        chatId: id,
        senderId: user.id,
        body: `Custom offer: $${(parsed.data.amountCents / 100).toFixed(2)}`,
      },
    });
    return c;
  });

  await notify(chat.buyerId, "order", "New custom offer", "chat", id).catch(
    () => undefined,
  );
  return ok({ data: updated });
}
