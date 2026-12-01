import { AdminShell, type AdminNavCounts } from "./_components/shell";
import { requireAdminPage } from "./_components/guard";
import { prisma } from "@/lib/admin";

// Admin pages read the live DB on every request — never prerender at
// build time (no DATABASE_URL exists at build time in this workspace).
export const dynamic = "force-dynamic";

/** Sidebar badges. Any query failing (DB down) falls back to 0 — a badge
 *  must never crash the whole admin shell. */
async function getNavCounts(): Promise<AdminNavCounts> {
  const zero: AdminNavCounts = {
    pendingKyc: 0,
    openDisputes: 0,
    openTickets: 0,
    pendingWithdrawals: 0,
  };
  try {
    const [pendingKyc, openDisputes, openTickets, pendingWithdrawals] =
      await Promise.all([
        prisma.user.count({
          where: {
            OR: [{ idVerificationStatus: "pending" }, { diditStatus: "review" }],
          },
        }),
        prisma.order.count({ where: { disputeStatus: "open" } }),
        (prisma as any).supportTicket.count({
          where: { status: { in: ["open", "in_progress"] } },
        }),
        prisma.walletTransaction.count({
          where: { type: "withdraw", status: "pending" },
        }),
      ]);
    return { pendingKyc, openDisputes, openTickets, pendingWithdrawals };
  } catch {
    return zero;
  }
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminPage();
  const counts = await getNavCounts();
  return (
    <div className="min-h-[calc(100vh-10rem)] rounded-[32px] bg-[#F4F6F8] p-4 sm:p-6">
      <AdminShell counts={counts} email={admin.email}>
        {children}
      </AdminShell>
    </div>
  );
}
