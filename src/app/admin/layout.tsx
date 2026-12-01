import Link from "next/link";
import { requireAdminPage } from "./_components/guard";

// Admin pages read the live DB on every request — never prerender at
// build time (no DATABASE_URL exists at build time in this workspace).
export const dynamic = "force-dynamic";

const TABS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/listings", label: "Listings" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/promo-codes", label: "Promo codes" },
  { href: "/admin/banners", label: "Banners" },
  { href: "/admin/tickets", label: "Tickets" },
  { href: "/admin/wallet", label: "Wallet" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/activity", label: "Activity" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminPage();
  return (
    <div className="min-h-screen bg-white text-[#1B2530]">
      <header className="border-b border-[#1B2530]/10 bg-[#1B2530] px-4 py-3 text-white">
        <div className="flex items-center justify-between gap-3">
          <h1 className="vf-logo shrink-0 text-lg text-white">Vio Flip — Admin</h1>
          <span className="min-w-0 truncate text-xs opacity-80">{admin.email}</span>
        </div>
        <nav className="mt-3 flex flex-wrap gap-1">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="rounded-md px-2.5 py-1.5 text-xs font-bold text-white/80 hover:bg-white/10 hover:text-white"
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="w-full px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
