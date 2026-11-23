// POST /api/v1/admin/listings/[id]/feature — toggle featured flag.
import {
  adminOrNull,
  audit,
  forbidden,
  notFound,
  prisma,
} from "@/lib/admin";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing) return notFound("Listing not found");

  const updated = await prisma.listing.update({
    where: { id },
    data: { featured: !listing.featured },
  });

  await audit("listing.feature", admin.id, "listing", id, {
    featured: !listing.featured,
  });
  return Response.json({ data: updated });
}

