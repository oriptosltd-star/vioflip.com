// PATCH / DELETE /api/v1/admin/promo-codes/[id].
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
  percentOff: z.number().int().min(1).max(100).optional(),
  active: z.boolean().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errResponse("validation", "Invalid body", 422);
  if (Object.keys(parsed.data).length === 0)
    return errResponse("validation", "Nothing to update", 422);

  const promo = await (prisma as any).promoCode.findUnique({ where: { id } });
  if (!promo) return notFound("Promo code not found");

  const updated = await (prisma as any).promoCode.update({
    where: { id },
    data: {
      ...parsed.data,
      expiresAt:
        parsed.data.expiresAt === undefined
          ? undefined
          : parsed.data.expiresAt
            ? new Date(parsed.data.expiresAt)
            : null,
    },
  });
  await audit("promo.update", admin.id, "promoCode", id, parsed.data);
  return Response.json({ data: updated });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const promo = await (prisma as any).promoCode.findUnique({ where: { id } });
  if (!promo) return notFound("Promo code not found");

  await (prisma as any).promoCode.delete({ where: { id } });
  await audit("promo.delete", admin.id, "promoCode", id, { code: promo.code });
  return Response.json({ data: { deleted: true } });
}
