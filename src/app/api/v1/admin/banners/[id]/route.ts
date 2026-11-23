// PATCH / DELETE /api/v1/admin/banners/[id].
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
  title: z.string().min(1).max(120).optional(),
  imageUrl: z.string().url().nullable().optional(),
  linkUrl: z.string().url().nullable().optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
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

  const banner = await (prisma as any).banner.findUnique({ where: { id } });
  if (!banner) return notFound("Banner not found");

  const updated = await (prisma as any).banner.update({
    where: { id },
    data: parsed.data,
  });
  await audit("banner.update", admin.id, "banner", id, parsed.data);
  return Response.json({ data: updated });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const banner = await (prisma as any).banner.findUnique({ where: { id } });
  if (!banner) return notFound("Banner not found");

  await (prisma as any).banner.delete({ where: { id } });
  await audit("banner.delete", admin.id, "banner", id, { title: banner.title });
  return Response.json({ data: { deleted: true } });
}
