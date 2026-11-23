// GET / POST /api/v1/admin/categories — drives the storefront grid.
import { z } from "zod";
import {
  adminOrNull,
  audit,
  errResponse,
  forbidden,
  paged,
  parsePagination,
  prisma,
} from "@/lib/admin";

const Body = z.object({
  slug: z.string().min(1).max(60).regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(80),
  icon: z.string().min(1).max(80),
  parentId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const sp = new URL(req.url).searchParams;
  const { page, limit, skip } = parsePagination(sp);
  const [rows, total] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ name: "asc" }],
      skip,
      take: limit,
    }),
    prisma.category.count(),
  ]);
  return paged(rows, total, page, limit);
}

export async function POST(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errResponse("validation", "Invalid body", 422);

  const existing = await prisma.category.findUnique({
    where: { slug: parsed.data.slug },
  });
  if (existing) return errResponse("conflict", "Slug already exists", 409);

  const created = await prisma.category.create({ data: parsed.data });
  await audit("category.create", admin.id, "category", created.id, {
    slug: created.slug,
  });
  return Response.json({ data: created }, { status: 201 });
}
