// PATCH /api/v1/admin/users/[id] — role / isBanned / trustLevel.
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
  role: z.enum(["buyer", "seller", "both", "admin", "support"]).optional(),
  isBanned: z.boolean().optional(),
  trustLevel: z.enum(["new", "verified", "trusted", "elite"]).optional(),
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

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return notFound("User not found");
  if (id === admin.id && parsed.data.role && parsed.data.role !== "admin")
    return errResponse("forbidden", "Cannot demote yourself", 403);

  const updated = await prisma.user.update({
    where: { id },
    data: parsed.data as never,
  });

  await audit("user.update", admin.id, "user", id, parsed.data);
  return Response.json({ data: updated });
}
