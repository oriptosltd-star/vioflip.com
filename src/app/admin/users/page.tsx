import { prisma } from "@/lib/admin";
import { formatUSD, formatDate } from "../_components/format";
import { ActionButton } from "../_components/actions";
import { UserRoleForm } from "../_components/forms";
import { Badge, EmptyState } from "@/components/ui";

const ROLES = ["buyer", "seller", "both", "admin", "support"];

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; banned?: string }>;
}) {
  const sp = await searchParams;
  const where: Record<string, unknown> = {};
  if (sp.role) where.role = sp.role;
  if (sp.banned === "true") where.isBanned = true;
  if (sp.banned === "false") where.isBanned = false;
  if (sp.q) {
    where.OR = [
      { username: { contains: sp.q, mode: "insensitive" } },
      { email: { contains: sp.q, mode: "insensitive" } },
    ];
  }

  const users = await prisma.user.findMany({
    where: where as never,
    select: {
      id: true, username: true, email: true, role: true, trustLevel: true,
      idVerified: true, completedDeals: true, walletBalanceCents: true,
      isBanned: true, createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <h2 className="text-2xl font-semibold">Users</h2>
      <p className="mt-1 text-sm text-ink/55">
        Search, suspend, change role or trust level. Role and trust changes
        are saved per user and written to the audit log.
      </p>
      <form method="get" className="mt-4 flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search username / email"
          className="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-brand"
        />
        <select
          name="role"
          defaultValue={sp.role ?? ""}
          className="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-brand"
        >
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select
          name="banned"
          defaultValue={sp.banned ?? ""}
          className="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-brand"
        >
          <option value="">All</option>
          <option value="true">Banned</option>
          <option value="false">Active</option>
        </select>
        <button className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-[#0063d6]">
          Filter
        </button>
      </form>

      {users.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No users found" hint="Try a different search or filter." />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-[32px] border border-line bg-white shadow-sm">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase text-ink/50">
                <th className="px-4 py-3 pr-2">User</th>
                <th className="px-2 py-3">Role / Trust</th>
                <th className="px-2 py-3">ID verified</th>
                <th className="px-2 py-3">Deals</th>
                <th className="px-2 py-3">Balance</th>
                <th className="px-2 py-3">Status</th>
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
                    <UserRoleForm userId={u.id} role={u.role} trustLevel={u.trustLevel} />
                  </td>
                  <td className="px-2 py-3">
                    <Badge tone={u.idVerified ? "green" : "gray"}>
                      {u.idVerified ? "Yes" : "No"}
                    </Badge>
                  </td>
                  <td className="px-2 py-3">{u.completedDeals}</td>
                  <td className="px-2 py-3 font-bold">{formatUSD(u.walletBalanceCents)}</td>
                  <td className="px-2 py-3">
                    <Badge tone={u.isBanned ? "coral" : "green"}>
                      {u.isBanned ? "Banned" : "Active"}
                    </Badge>
                  </td>
                  <td className="px-2 py-3">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3">
                    {u.isBanned ? (
                      <ActionButton
                        label="Activate"
                        url={`/api/v1/admin/users/${u.id}/activate`}
                      />
                    ) : (
                      <ActionButton
                        label="Suspend"
                        url={`/api/v1/admin/users/${u.id}/suspend`}
                        danger
                        confirmText={`Suspend ${u.username}?`}
                      />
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
