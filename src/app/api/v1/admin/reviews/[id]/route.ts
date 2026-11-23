// DELETE /api/v1/admin/reviews/[id] — remove a review.
import { adminOrNull, audit, forbidden, notFound, prisma } from "@/lib/admin";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) return notFound("Review not found");

  await prisma.review.delete({ where: { id } });
  await audit("review.delete", admin.id, "review", id, {
    sellerId: review.sellerId,
    rating: review.rating,
  });
  return Response.json({ data: { deleted: true } });
}
