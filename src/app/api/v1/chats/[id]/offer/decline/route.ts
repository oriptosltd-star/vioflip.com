// POST /api/v1/chats/[id]/offer/decline — buyer declines the custom offer.

import { NextRequest } from "next/server";
import { prisma } from "../../../../../../../lib/prisma";
import { currentUser, err, ok } from "../../../../../../../lib/http";
import { notify } from "../../../../../../../lib/notify";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const chat = await prisma.chat.findUnique({ where: { id } });
  if (!chat) return err("not_found", "Chat not found", 404);
  if (chat.buyerId !== user.id) {
    return err("forbidden", "Only the buyer can decline an offer", 403);
  }
  if (chat.customOfferStatus !== "pending") {
    return err("conflict", "No pending offer", 409);
  }

  const updated = await prisma.chat.update({
    where: { id },
    data: { customOfferStatus: "declined" },
  });
  await notify(chat.sellerId, "order", "Custom offer declined", "chat", id).catch(
    () => undefined,
  );
  return ok({ data: updated });
}
