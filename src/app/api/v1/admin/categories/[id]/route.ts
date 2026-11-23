// PATCH / DELETE /api/v1/admin/categories/[id].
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
  slug: z.string().min(1).max(60).regex(/^[a-z0-9-]+$/).optional(),
  name: z.string().min(1).max(80).optional(),
  icon: z.string().min(1).max(80).optional(),
  parentId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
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

  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) return notFound("Category not found");

  const updated = await prisma.category.update({
    where: { id },
    data: parsed.data,
  });
  await audit("category.update", admin.id, "category", id, parsed.data);
  return Response.json({ data: updated });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) return notFound("Category not found");
  if (category.listingCount > 0)
    return errResponse("conflict", "Category has listings", 409);

  await prisma.category.delete({ where: { id } });
  await audit("category.delete", admin.id, "category", id, {
    slug: category.slug,
  });
  return Response.json({ data: { deleted: true } });
}
