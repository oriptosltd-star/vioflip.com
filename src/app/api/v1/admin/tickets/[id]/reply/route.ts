// POST /api/v1/admin/tickets/[id]/reply — store reply + set in_progress.
// NOTE: SupportTicket has no reply field/relation in the current schema
// (Module 2). The reply text is recorded in the AuditLog meta and the ticket
// moves to in_progress. If Module 2 adds a SupportTicketReply model or a
// `reply` field, store the reply there instead.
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
  reply: z.string().min(1).max(4000),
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

  const ticket = await (prisma as any).supportTicket.findUnique({
    where: { id },
  });
  if (!ticket) return notFound("Ticket not found");
  if (ticket.status === "closed")
    return errResponse("conflict", "Ticket is closed", 409);

  const updated = await (prisma as any).supportTicket.update({
    where: { id },
    data: { status: "in_progress" },
  });
  await audit("ticket.reply", admin.id, "supportTicket", id, {
    reply: parsed.data.reply,
  });
  return Response.json({ data: updated });
}
