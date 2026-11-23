// POST /api/v1/admin/reports/[id]/resolve — resolved or dismissed.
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
  outcome: z.enum(["resolved", "dismissed"]),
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

  const report = await (prisma as any).report.findUnique({ where: { id } });
  if (!report) return notFound("Report not found");
  if (report.status !== "open")
    return errResponse("conflict", `Report already ${report.status}`, 409);

  const updated = await (prisma as any).report.update({
    where: { id },
    data: { status: parsed.data.outcome },
  });
  await audit("report.resolve", admin.id, "report", id, {
    outcome: parsed.data.outcome,
  });
  return Response.json({ data: updated });
}
