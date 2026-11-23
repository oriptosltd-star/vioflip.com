// GET /api/v1/me/notifications — paginated, unread first.

import { NextRequest } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { currentUser, err, pageParams, pageResponse } from "../../../../../lib/http";

export async function GET(req: NextRequest) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { page, limit } = pageParams(req);

  const where = { userId: user.id };
  const [total, notifications] = await Promise.all([
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      orderBy: [{ isRead: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);
  return pageResponse(notifications, page, limit, total);
}
