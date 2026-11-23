// In-app notifications + realtime push. Source: CONTRACTS.md §3,
// docs/api-data-model.md §2.8. Writes a Notification row, then triggers
// the user's private Pusher channel when Pusher is configured.

import { prisma } from "./prisma";
import { trigger } from "./pusher";

export type NotificationType =
  | "message"
  | "order"
  | "payment"
  | "verification"
  | "dispute"
  | "review";

export async function notify(
  userId: string,
  type: string,
  title: string,
  refType?: string,
  refId?: string,
): Promise<void> {
  const row = await prisma.notification.create({
    data: {
      userId,
      type,
      title,
      refType: refType ?? null,
      refId: refId ?? null,
    },
  });
  await trigger(`private-user-${userId}`, "notification", {
    id: row.id,
    type,
    title,
    refType: refType ?? null,
    refId: refId ?? null,
    createdAt: row.createdAt.toISOString(),
  });
}
