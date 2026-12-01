// POST /api/v1/admin/listings/bulk — { ids: string[], action }.
// Applies approve / reject / feature / unfeature / pause to many listings.
// Each listing is updated only when the transition applies to its current
// status (see bulkListingUpdate); the rest are counted as skipped.
import { z } from "zod";
import {
  adminOrNull,
  audit,
  errResponse,
  forbidden,
  notFound,
  prisma,
} from "@/lib/admin";
import { BULK_ACTIONS, bulkListingUpdate } from "@/lib/admin-ops";

const Body = z.object({
  ids: z.array(z.string().min(1)).min(1).max(50),
  action: z.enum(BULK_ACTIONS as [string, ...string[]]),
});

export async function POST(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errResponse("validation", "Invalid body", 422);
  const { ids, action } = parsed.data;

  const listings = await prisma.listing.findMany({
    where: { id: { in: [...new Set(ids)] } },
    select: { id: true, status: true, featured: true },
  });
  if (listings.length === 0) return notFound("No listings found");

  let updated = 0;
  let skipped = 0;
  for (const listing of listings) {
    const data = bulkListingUpdate(
      action as (typeof BULK_ACTIONS)[number],
      listing,
    );
    if (!data) {
      skipped++;
      continue;
    }
    await prisma.listing.update({ where: { id: listing.id }, data });
    updated++;
  }

  await audit("listings.bulk", admin.id, "listing", undefined, {
    action,
    updated,
    skipped,
    ids: listings.map((l) => l.id),
  });
  return Response.json({ data: { updated, skipped } });
}
