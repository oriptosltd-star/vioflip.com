import { prisma } from "@/lib/admin";
import { formatUSD, formatDate } from "../_components/format";
import { ActionButton } from "../_components/actions";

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
      <h2 className="text-2xl font-black italic">Users</h2>
      <form method="get" className="mt-4 flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search username / email"
          className="rounded-md border border-[#1B2530]/20 px-3 py-2 text-sm"
        />
        <select
          name="role"
          defaultValue={sp.role ?? ""}
          className="rounded-md border border-[#1B2530]/20 px-3 py-2 text-sm"
        >
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select
          name="banned"
          defaultValue={sp.banned ?? ""}
          className="rounded-md border border-[#1B2530]/20 px-3 py-2 text-sm"
        >
          <option value="">All</option>
          <option value="true">Banned</option>
          <option value="false">Active</option>
        </select>
        <button className="rounded-md bg-[#0077FE] px-4 py-2 text-sm font-bold text-white">
          Filter
        </button>
      </form>

      {users.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2530]/60">No users found.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#1B2530]/60">
              <th className="py-2 pr-2">User</th>
              <th className="py-2 pr-2">Role</th>
              <th className="py-2 pr-2">Trust</th>
              <th className="py-2 pr-2">ID verified</th>
              <th className="py-2 pr-2">Deals</th>
              <th className="py-2 pr-2">Balance</th>
              <th className="py-2 pr-2">Status</th>
              <th className="py-2 pr-2">Joined</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b">
                <td className="py-2 pr-2">
                  <div className="font-bold">{u.username}</div>
                  <div className="text-xs text-[#1B2530]/60">{u.email}</div>
                </td>
                <td className="py-2 pr-2">{u.role}</td>
                <td className="py-2 pr-2">{u.trustLevel}</td>
                <td className="py-2 pr-2">{u.idVerified ? "Yes" : "No"}</td>
                <td className="py-2 pr-2">{u.completedDeals}</td>
                <td className="py-2 pr-2">{formatUSD(u.walletBalanceCents)}</td>
                <td className="py-2 pr-2">{u.isBanned ? "Banned" : "Active"}</td>
                <td className="py-2 pr-2">{formatDate(u.createdAt)}</td>
                <td className="py-2">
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
