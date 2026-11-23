// POST /api/v1/admin/listings/[id]/review — approve or reject a listing.
import { z } from "zod";
import {
  adminOrNull,
  audit,
  errResponse,
  forbidden,
  notFound,
  prisma,
} from "@/lib/admin";

const Body = z.object({
  decision: z.enum(["approve", "reject"]),
  reason: z.string().max(500).optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errResponse("validation", "Invalid body", 422);

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing) return notFound("Listing not found");

  const status = parsed.data.decision === "approve" ? "live" : "rejected";
  const updated = await prisma.listing.update({
    where: { id },
    data: {
      status: status as never,
      publishedAt: parsed.data.decision === "approve" ? new Date() : undefined,
    },
  });

  await audit("listing.review", admin.id, "listing", id, {
    decision: parsed.data.decision,
    reason: parsed.data.reason ?? null,
  });
  return Response.json({ data: updated });
}
