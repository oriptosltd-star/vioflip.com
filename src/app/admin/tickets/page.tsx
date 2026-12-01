import { prisma } from "@/lib/admin";
import { formatDate } from "../_components/format";
import { ReplyForm } from "../_components/forms";
import { ActionButton } from "../_components/actions";

const STATUSES = ["open", "in_progress", "closed"];

export default async function AdminTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const where = sp.status ? { status: sp.status } : {};

  const tickets = await (prisma as any).supportTicket.findMany({
    where,
    include: {
      user: { select: { username: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <h2 className="text-2xl font-semibold">Support tickets</h2>
      <form method="get" className="mt-4 flex flex-wrap gap-2">
        <select
          name="status"
          defaultValue={sp.status ?? ""}
          className="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-brand"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-[#0063d6]">
          Filter
        </button>
      </form>

      {tickets.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2530]/60">No tickets found.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {tickets.map((t: any) => (
            <div key={t.id} className="rounded-full border border-[#1B2530]/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold">{t.subject}</span>
                  <span className="ml-2 text-xs text-[#1B2530]/60">
                    {t.user?.username ?? "—"} · {formatDate(t.createdAt)}
                  </span>
                </div>
                <span className="rounded-full bg-[#0077FE]/10 px-2 py-0.5 text-xs font-bold text-[#0077FE]">
                  {t.status}
                </span>
              </div>
              <p className="mt-2 text-sm">{t.message}</p>
              {t.status !== "closed" && (
                <div className="mt-3 flex flex-wrap items-start gap-2">
                  <div className="min-w-64 flex-1">
                    <ReplyForm ticketId={t.id} />
                  </div>
                  <ActionButton
                    label="Close"
                    url={`/api/v1/admin/tickets/${t.id}/close`}
                    danger
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
