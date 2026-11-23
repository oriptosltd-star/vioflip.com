// GET / POST /api/v1/admin/banners.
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
  title: z.string().min(1).max(120),
  imageUrl: z.string().url().nullable().optional(),
  linkUrl: z.string().url().nullable().optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const sp = new URL(req.url).searchParams;
  const { page, limit, skip } = parsePagination(sp);
  const [rows, total] = await Promise.all([
    (prisma as any).banner.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      skip,
      take: limit,
    }),
    (prisma as any).banner.count(),
  ]);
  return paged(rows, total, page, limit);
}

export async function POST(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errResponse("validation", "Invalid body", 422);

  const created = await (prisma as any).banner.create({
    data: {
      title: parsed.data.title,
      imageUrl: parsed.data.imageUrl ?? null,
      linkUrl: parsed.data.linkUrl ?? null,
      active: parsed.data.active ?? true,
      sortOrder: parsed.data.sortOrder ?? 0,
    },
  });
  await audit("banner.create", admin.id, "banner", created.id, {
    title: created.title,
  });
  return Response.json({ data: created }, { status: 201 });
}
