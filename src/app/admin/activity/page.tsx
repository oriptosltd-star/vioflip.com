import { prisma } from "@/lib/admin";
import { formatDateTime } from "../_components/format";

export default async function AdminActivityPage() {
  const rows = await (prisma as any).auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <h2 className="text-2xl font-black italic">Activity</h2>
      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2530]/60">No activity yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#1B2530]/60">
              <th className="py-2 pr-2">Action</th>
              <th className="py-2 pr-2">Actor</th>
              <th className="py-2 pr-2">Target</th>
              <th className="py-2 pr-2">Details</th>
              <th className="py-2">Date</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any) => (
              <tr key={r.id} className="border-b">
                <td className="py-2 pr-2 font-bold">{r.action}</td>
                <td className="py-2 pr-2 font-mono text-xs">{r.actorId ?? "—"}</td>
                <td className="py-2 pr-2">
                  {r.targetType ? `${r.targetType}:${String(r.targetId ?? "").slice(0, 8)}` : "—"}
                </td>
                <td className="py-2 pr-2 text-xs">
                  {r.meta ? JSON.stringify(r.meta) : "—"}
                </td>
                <td className="py-2">{formatDateTime(r.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
