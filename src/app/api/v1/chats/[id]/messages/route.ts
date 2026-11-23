// GET /api/v1/chats/[id]/messages — messages, masked server-side.
// POST /api/v1/chats/[id]/messages — send a message / screenshots.
// Body is masked on write AND on read. Attachments are screenshot URLs only,
// persisted on ChatMessage.attachments.

import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../lib/prisma";
import {
  canAccessChat,
  currentUser,
  err,
  ok,
  pageParams,
  pageResponse,
  readJson,
  zodErr,
} from "../../../../../../lib/http";
import { maskContacts } from "../../../../../../lib/mask";
import { notify } from "../../../../../../lib/notify";
import { trigger } from "../../../../../../lib/pusher";

const sendSchema = z.object({
  body: z.string().trim().min(1).max(5000),
  attachments: z.array(z.string().url()).max(5).optional().default([]),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const chat = await prisma.chat.findUnique({
    where: { id },
    select: { id: true, buyerId: true, sellerId: true },
  });
  if (!chat) return err("not_found", "Chat not found", 404);
  if (!canAccessChat(user, chat)) return err("forbidden", "Not your chat", 403);

  const { page, limit } = pageParams(req);
  const where = { chatId: id };
  const [total, messages] = await Promise.all([
    prisma.chatMessage.count({ where }),
    prisma.chatMessage.findMany({
      where,
      orderBy: { createdAt: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  // Mark the other party's messages as read.
  await prisma.chatMessage.updateMany({
    where: { chatId: id, senderId: { not: user.id }, readAt: null },
    data: { readAt: new Date() },
  });

  const data = messages.map((m) => ({
    id: m.id,
    chatId: m.chatId,
    senderId: m.senderId,
    body: maskContacts(m.body),
    attachments: m.attachments,
    createdAt: m.createdAt,
    readAt: m.readAt,
  }));
  return pageResponse(data, page, limit, total);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const chat = await prisma.chat.findUnique({ where: { id } });
  if (!chat) return err("not_found", "Chat not found", 404);
  if (!canAccessChat(user, chat)) return err("forbidden", "Not your chat", 403);

  const json = await readJson(req);
  if (json === null) return err("validation", "Invalid JSON body", 400);
  const parsed = sendSchema.safeParse(json);
  if (!parsed.success) return zodErr(parsed.error);
  const { body, attachments } = parsed.data;

  const masked = maskContacts(body);
  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.chatMessage.create({
      data: { chatId: id, senderId: user.id, body: masked, attachments },
    });
    await tx.chat.update({
      where: { id },
      data: { updatedAt: new Date() },
    });
    return created;
  });

  const otherId = chat.buyerId === user.id ? chat.sellerId : chat.buyerId;
  await notify(otherId, "message", "New message", "chat", id).catch(
    () => undefined,
  );
  await trigger(`private-chat-${id}`, "message", {
    chatId: id,
    messageId: message.id,
    senderId: user.id,
  });

  return ok(
    {
      data: {
        id: message.id,
        chatId: message.chatId,
        senderId: message.senderId,
        body: maskContacts(message.body),
        attachments: message.attachments,
        createdAt: message.createdAt,
        readAt: message.readAt,
      },
    },
    201,
  );
}
