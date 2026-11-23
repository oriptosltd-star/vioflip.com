// POST /api/v1/admin/tickets/[id]/close.
import { adminOrNull, audit, errResponse, forbidden, notFound, prisma } from "@/lib/admin";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const ticket = await (prisma as any).supportTicket.findUnique({
    where: { id },
  });
  if (!ticket) return notFound("Ticket not found");
  if (ticket.status === "closed")
    return errResponse("conflict", "Ticket already closed", 409);

  const updated = await (prisma as any).supportTicket.update({
    where: { id },
    data: { status: "closed" },
  });
  await audit("ticket.close", admin.id, "supportTicket", id, {});
  return Response.json({ data: updated });
}
