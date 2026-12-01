import { prisma } from "@/lib/admin";
import { formatDate } from "../_components/format";
import { ActionButton } from "../_components/actions";

const STATUSES = ["open", "resolved", "dismissed"];

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const where = sp.status ? { status: sp.status } : {};

  const reports = await (prisma as any).report.findMany({
    where,
    include: {
      reporter: { select: { username: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <h2 className="text-2xl font-semibold">Reports</h2>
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

      {reports.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2530]/60">No reports found.</p>
      ) : (
        <div className="overflow-x-auto rounded-[32px] border border-line bg-white shadow-sm">
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#1B2530]/60">
              <th className="py-2 pr-2">Reporter</th>
              <th className="py-2 pr-2">Listing</th>
              <th className="py-2 pr-2">Order</th>
              <th className="py-2 pr-2">Reason</th>
              <th className="py-2 pr-2">Status</th>
              <th className="py-2 pr-2">Date</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r: any) => (
              <tr key={r.id} className="border-b">
                <td className="py-2 pr-2">{r.reporter?.username ?? "—"}</td>
                <td className="py-2 pr-2 font-mono text-xs">{r.listingId ?? "—"}</td>
                <td className="py-2 pr-2 font-mono text-xs">{r.orderId ?? "—"}</td>
                <td className="py-2 pr-2">{r.reason}</td>
                <td className="py-2 pr-2">{r.status}</td>
                <td className="py-2 pr-2">{formatDate(r.createdAt)}</td>
                <td className="py-2">
                  {r.status === "open" && (
                    <span className="flex flex-wrap gap-1">
                      <ActionButton
                        label="Resolve"
                        url={`/api/v1/admin/reports/${r.id}/resolve`}
                        body={{ outcome: "resolved" }}
                      />
                      <ActionButton
                        label="Dismiss"
                        url={`/api/v1/admin/reports/${r.id}/resolve`}
                        body={{ outcome: "dismissed" }}
                        danger
                      />
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
