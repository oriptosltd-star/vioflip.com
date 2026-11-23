// POST /api/v1/me/notifications/[id]/read — mark one notification read.

import { NextRequest } from "next/server";
import { prisma } from "../../../../../../../lib/prisma";
import { currentUser, err, ok } from "../../../../../../../lib/http";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const notification = await prisma.notification.findUnique({ where: { id } });
  if (!notification || notification.userId !== user.id) {
    return err("not_found", "Notification not found", 404);
  }
  const updated = await prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });
  return ok({ data: updated });
}
