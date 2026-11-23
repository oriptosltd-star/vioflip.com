// POST /api/v1/listings/[id]/chat — start / get pre-sale chat with seller.
// NOTE: this route lives under src/app/api/v1/listings/, a directory owned
// by Module 2 — built here because the task assigns it to Module 6.

import { NextRequest } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { currentUser, err, ok } from "../../../../../../lib/http";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { id: true, sellerId: true, status: true },
  });
  if (!listing) return err("not_found", "Listing not found", 404);
  if (listing.sellerId === user.id) {
    return err("conflict", "Cannot chat with yourself", 409);
  }
  if (listing.status === "sold") {
    return err("conflict", "Listing already sold", 409);
  }

  const chat = await prisma.$transaction(async (tx) => {
    const existing = await tx.chat.findFirst({
      where: { listingId: id, buyerId: user.id },
    });
    if (existing) return existing;
    const created = await tx.chat.create({
      data: { listingId: id, buyerId: user.id, sellerId: listing.sellerId },
    });
    await tx.listing.update({
      where: { id },
      data: { chatCount: { increment: 1 } },
    });
    return created;
  });

  return ok({ data: chat }, 201);
}
