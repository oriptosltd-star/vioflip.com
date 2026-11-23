// POST /api/v1/chats/[id]/ask-support — add support to the chat.
// SCHEMA GAP (Module 2): Chat has no support-participant field yet, so
// "adding support" means: a system message is recorded in the chat and
// every support/admin user is notified; support can already read any chat
// (canAccessChat allows staff). Module 2 should add e.g.
// `supportUserId String?` to Chat for a persistent assignment.

import { NextRequest } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { canAccessChat, currentUser, err, ok } from "../../../../../../lib/http";
import { notify } from "../../../../../../lib/notify";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const chat = await prisma.chat.findUnique({ where: { id } });
  if (!chat) return err("not_found", "Chat not found", 404);
  if (!canAccessChat(user, chat)) return err("forbidden", "Not your chat", 403);
  if (chat.buyerId !== user.id && chat.sellerId !== user.id) {
    return err("forbidden", "Only a chat participant can ask for support", 403);
  }

  const staff = await prisma.user.findMany({
    where: { role: { in: ["support", "admin"] } },
    select: { id: true },
  });

  await prisma.chatMessage.create({
    data: {
      chatId: id,
      senderId: user.id,
      body: "Support requested.",
    },
  });

  for (const member of staff) {
    await notify(
      member.id,
      "dispute",
      "Support requested in chat",
      "chat",
      id,
    ).catch(() => undefined);
  }

  return ok({ data: { chatId: id, supportNotified: staff.length } });
}
