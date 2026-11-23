// POST /api/v1/me/notifications/read-all — mark all own notifications read.

import { NextRequest } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { currentUser, err, ok } from "../../../../../../lib/http";

export async function POST(_req: NextRequest) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const result = await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true },
  });
  return ok({ data: { markedRead: result.count } });
}
