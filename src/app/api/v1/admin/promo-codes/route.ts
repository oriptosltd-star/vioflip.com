// GET / POST /api/v1/admin/promo-codes.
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
  code: z.string().min(1).max(30).regex(/^[A-Z0-9_-]+$/i),
  percentOff: z.number().int().min(1).max(100),
  active: z.boolean().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const sp = new URL(req.url).searchParams;
  const { page, limit, skip } = parsePagination(sp);
  const [rows, total] = await Promise.all([
    (prisma as any).promoCode.findMany({
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    (prisma as any).promoCode.count(),
  ]);
  return paged(rows, total, page, limit);
}

export async function POST(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errResponse("validation", "Invalid body", 422);

  const code = parsed.data.code.toUpperCase();
  const existing = await (prisma as any).promoCode.findUnique({ where: { code } });
  if (existing) return errResponse("conflict", "Code already exists", 409);

  const created = await (prisma as any).promoCode.create({
    data: {
      code,
      percentOff: parsed.data.percentOff,
      active: parsed.data.active ?? true,
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
    },
  });
  await audit("promo.create", admin.id, "promoCode", created.id, { code });
  return Response.json({ data: created }, { status: 201 });
}
