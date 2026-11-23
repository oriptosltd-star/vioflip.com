// GET /api/v1/me/chats — chat list for the signed-in user.
// Includes the other party, listing/order context, and the last message
// (masked server-side).
// NOTE: Chat has no User relations in the schema, so parties are fetched
// with a separate query instead of `include`.

import { NextRequest } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { currentUser, err, pageParams, pageResponse } from "../../../../../lib/http";
import { maskContacts } from "../../../../../lib/mask";

export async function GET(req: NextRequest) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { page, limit } = pageParams(req);

  const where = { OR: [{ buyerId: user.id }, { sellerId: user.id }] };
  const [total, chats] = await Promise.all([
    prisma.chat.count({ where }),
    prisma.chat.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { body: true, createdAt: true, senderId: true },
        },
      },
    }),
  ]);

  const otherIds = [
    ...new Set(
      chats.map((c) => (c.buyerId === user.id ? c.sellerId : c.buyerId)),
    ),
  ];
  const others = await prisma.user.findMany({
    where: { id: { in: otherIds } },
    select: { id: true, username: true, avatarUrl: true },
  });
  const otherById = new Map(others.map((u) => [u.id, u]));

  const listingIds = [...new Set(chats.map((c) => c.listingId).filter(Boolean))] as string[];
  const orderIds = [...new Set(chats.map((c) => c.orderId).filter(Boolean))] as string[];
  const [listings, orders] = await Promise.all([
    listingIds.length
      ? prisma.listing.findMany({
          where: { id: { in: listingIds } },
          select: { id: true, title: true, priceCents: true, platform: true },
        })
      : Promise.resolve([]),
    orderIds.length
      ? prisma.order.findMany({
          where: { id: { in: orderIds } },
          select: { id: true, dealNumber: true, status: true },
        })
      : Promise.resolve([]),
  ]);
  const listingById = new Map(listings.map((l) => [l.id, l]));
  const orderById = new Map(orders.map((o) => [o.id, o]));

  const data = chats.map((chat) => {
    const otherId = chat.buyerId === user.id ? chat.sellerId : chat.buyerId;
    const last = chat.messages[0];
    return {
      id: chat.id,
      listingId: chat.listingId,
      orderId: chat.orderId,
      customOfferCents: chat.customOfferCents,
      customOfferStatus: chat.customOfferStatus,
      otherParty: otherById.get(otherId) ?? { id: otherId },
      listing: chat.listingId ? (listingById.get(chat.listingId) ?? null) : null,
      order: chat.orderId ? (orderById.get(chat.orderId) ?? null) : null,
      lastMessage: last
        ? {
            body: maskContacts(last.body),
            createdAt: last.createdAt,
            senderId: last.senderId,
          }
        : null,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
    };
  });

  return pageResponse(data, page, limit, total);
}
