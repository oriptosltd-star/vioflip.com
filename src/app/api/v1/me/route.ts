// GET /api/v1/me (current user) and PATCH /api/v1/me.
// Never exposes passwordHash or diditSessionId.
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, ok, parseBody, toErrorResponse } from "@/lib/validate";
import { Prisma } from "@prisma/client";
import { z } from "zod";

const meSelect = {
  id: true,
  username: true,
  email: true,
  avatarUrl: true,
  role: true,
  trustLevel: true,
  emailVerified: true,
  idVerified: true,
  idVerificationStatus: true,
  lastOnlineAt: true,
  completedDeals: true,
  totalSalesCents: true,
  ratingAvg: true,
  ratingCount: true,
  walletBalanceCents: true,
  notificationPrefs: true,
  isBanned: true,
  createdAt: true,
  updatedAt: true,
} as const;

const patchSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username may only contain letters, numbers, _ . -")
    .optional(),
  avatarUrl: z.string().url().max(500).nullable().optional(),
  notificationPrefs: z.record(z.unknown()).nullable().optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const me = await prisma.user.findUnique({ where: { id: user.id }, select: meSelect });
    if (!me) throw new ApiError(404, "user_not_found", "User not found");
    return ok({ ...me, ratingAvg: me.ratingAvg === null ? null : Number(me.ratingAvg) });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await parseBody(req, patchSchema);
    if (body.username) {
      const taken = await prisma.user.findFirst({
        where: { username: body.username, id: { not: user.id } },
        select: { id: true },
      });
      if (taken) throw new ApiError(409, "username_taken", "Username is already taken");
    }
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(body.username !== undefined ? { username: body.username } : {}),
        ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl } : {}),
        ...(body.notificationPrefs !== undefined
          ? {
              notificationPrefs:
                body.notificationPrefs === null
                  ? Prisma.JsonNull
                  : (body.notificationPrefs as Prisma.InputJsonValue),
            }
          : {}),
      },
      select: meSelect,
    });
    return ok({ ...updated, ratingAvg: updated.ratingAvg === null ? null : Number(updated.ratingAvg) });
  } catch (err) {
    return toErrorResponse(err);
  }
}
