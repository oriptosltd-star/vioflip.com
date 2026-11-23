// POST /api/v1/me/support-tickets — user opens a support ticket.
// (Coordinator addition: the Help page TicketForm posts here; the admin
// side — list/reply/close — lives under /api/v1/admin/tickets.)
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ok, parseBody, toErrorResponse } from "@/lib/validate";

const ticketSchema = z.object({
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(1).max(5000),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await parseBody(req, ticketSchema);
    const ticket = await prisma.supportTicket.create({
      data: { userId: user.id, subject: body.subject, message: body.message },
    });
    return ok({ data: ticket }, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
