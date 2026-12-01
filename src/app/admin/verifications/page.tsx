import { prisma } from "@/lib/admin";
import { formatDateTime } from "../_components/format";
import { ActionButton } from "../_components/actions";
import { Badge, EmptyState } from "@/components/ui";

const STATUSES = [
  { value: "pending", label: "Pending review" },
  { value: "review", label: "Didit flagged" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

export default async function AdminVerificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const status = sp.status ?? "pending";

  let where: Record<string, unknown> = {};
  if (status === "pending") {
    where = {
      OR: [{ idVerificationStatus: "pending" }, { diditStatus: "review" }],
    };
  } else if (status === "review") {
    where = { diditStatus: "review" };
  } else if (status === "approved" || status === "rejected") {
    where = { idVerificationStatus: status };
  }

  const users = await prisma.user.findMany({
    where: where as never,
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      idVerified: true,
      idVerificationStatus: true,
      diditStatus: true,
      diditSessionId: true,
      diditVerifiedAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <h2 className="text-2xl font-semibold">KYC Verification</h2>
      <p className="mt-1 text-sm text-ink/55">
        Didit checks users automatically. Only flagged or pending cases land
        here for manual review.
      </p>

      <div className="mt-4 flex flex-wrap gap-1">
        {STATUSES.map((s) => (
          <a
            key={s.value}
            href={`/admin/verifications?status=${s.value}`}
            aria-current={status === s.value ? "true" : undefined}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
              status === s.value
                ? "bg-brand text-white"
                : "text-ink/55 hover:bg-brandsoft hover:text-ink"
            }`}
          >
            {s.label}
          </a>
        ))}
      </div>

      {users.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Queue is clear"
            hint="No users are waiting for manual KYC review in this view."
          />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-[32px] border border-line bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase text-ink/50">
                <th className="px-4 py-3 pr-2">User</th>
                <th className="px-2 py-3">Status</th>
                <th className="px-2 py-3">Didit</th>
                <th className="px-2 py-3">Session</th>
                <th className="px-2 py-3">Joined</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3 pr-2">
                    <div className="font-bold text-ink">{u.username}</div>
                    <div className="text-xs text-ink/50">{u.email}</div>
                  </td>
                  <td className="px-2 py-3">
                    <Badge
                      tone={
                        u.idVerificationStatus === "approved"
                          ? "green"
                          : u.idVerificationStatus === "rejected"
                            ? "coral"
                            : "blue"
                      }
                    >
                      {u.idVerificationStatus}
                    </Badge>
                  </td>
                  <td className="px-2 py-3">{u.diditStatus ?? "—"}</td>
                  <td className="px-2 py-3 font-mono text-xs">
                    {u.diditSessionId ? `${u.diditSessionId.slice(0, 12)}…` : "—"}
                  </td>
                  <td className="px-2 py-3">{formatDateTime(u.createdAt)}</td>
                  <td className="px-4 py-3">
                    {u.idVerificationStatus !== "approved" &&
                      u.idVerificationStatus !== "rejected" && (
                        <span className="flex flex-wrap gap-1">
                          <ActionButton
                            label="Approve"
                            url={`/api/v1/admin/verifications/${u.id}/approve`}
                            confirmText="Approve this verification?"
                          />
                          <ActionButton
                            label="Reject"
                            url={`/api/v1/admin/verifications/${u.id}/reject`}
                            danger
                            confirmText="Reject this verification?"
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
