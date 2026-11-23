// POST /api/v1/admin/users/[id]/activate — unban a user.
import { adminOrNull, audit, forbidden, notFound, prisma } from "@/lib/admin";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return notFound("User not found");

  const updated = await prisma.user.update({
    where: { id },
    data: { isBanned: false },
  });
  await audit("user.activate", admin.id, "user", id, {});
  return Response.json({ data: updated });
}
