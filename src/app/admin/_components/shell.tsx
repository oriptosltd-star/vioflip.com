// Admin shell — Panze-style left sidebar + content area.
// Desktop: fixed 264px rail. Mobile: hamburger opens a drawer.
// Active item gets the Vio Flip blue gradient pill (the reference uses a
// purple-blue pill; ours stays on-brand blue #0077FE).
"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  IconActivity,
  IconAlert,
  IconEye,
  IconFlag,
  IconGrid,
  IconImage,
  IconLayers,
  IconPercent,
  IconReceipt,
  IconSettings,
  IconShieldCheck,
  IconStar,
  IconTag,
  IconTicket,
  IconUsers,
  IconWallet,
  IconWithdraw,
} from "./icons";

export type AdminNavCounts = {
  pendingKyc: number;
  openDisputes: number;
  openTickets: number;
  pendingWithdrawals: number;
};

type NavItem = {
  href: string;
  label: string;
  icon: (props: { className?: string }) => ReactNode;
  badge?: number;
  exact?: boolean;
};

function navItems(counts: AdminNavCounts): { section: string; items: NavItem[] }[] {
  return [
    {
      section: "Overview",
      items: [{ href: "/admin", label: "Dashboard", icon: (p) => <IconGrid {...p} />, exact: true }],
    },
    {
      section: "Marketplace",
      items: [
        { href: "/admin/listings", label: "Listings", icon: (p) => <IconTag {...p} /> },
        {
          href: "/admin/orders",
          label: "Orders",
          icon: (p) => <IconReceipt {...p} />,
          badge: counts.openDisputes,
        },
        { href: "/admin/users", label: "Users", icon: (p) => <IconUsers {...p} /> },
        {
          href: "/admin/verifications",
          label: "KYC Verification",
          icon: (p) => <IconShieldCheck {...p} />,
          badge: counts.pendingKyc,
        },
      ],
    },
    {
      section: "Money",
      items: [
        { href: "/admin/wallet", label: "Wallet", icon: (p) => <IconWallet {...p} /> },
        {
          href: "/admin/wallet?view=withdrawals",
          label: "Withdrawals",
          icon: (p) => <IconWithdraw {...p} />,
          badge: counts.pendingWithdrawals,
        },
      ],
    },
    {
      section: "Content",
      items: [
        { href: "/admin/categories", label: "Categories", icon: (p) => <IconLayers {...p} /> },
        { href: "/admin/banners", label: "Banners", icon: (p) => <IconImage {...p} /> },
        { href: "/admin/promo-codes", label: "Promo codes", icon: (p) => <IconPercent {...p} /> },
        { href: "/admin/reviews", label: "Reviews", icon: (p) => <IconStar {...p} /> },
      ],
    },
    {
      section: "Support",
      items: [
        {
          href: "/admin/tickets",
          label: "Tickets",
          icon: (p) => <IconTicket {...p} />,
          badge: counts.openTickets,
        },
        { href: "/admin/reports", label: "Reports", icon: (p) => <IconFlag {...p} /> },
        { href: "/admin/activity", label: "Activity", icon: (p) => <IconActivity {...p} /> },
      ],
    },
    {
      section: "System",
      items: [{ href: "/admin/settings", label: "Settings", icon: (p) => <IconSettings {...p} /> }],
    },
  ];
}

function SidebarContent({
  counts,
  pathname,
  view,
  onNavigate,
}: {
  counts: AdminNavCounts;
  pathname: string;
  view: string | null;
  onNavigate?: () => void;
}) {
  const sections = navItems(counts);
  return (
    <div className="flex h-full flex-col">
      <Link href="/admin" onClick={onNavigate} className="flex items-center gap-2 px-5 pb-2 pt-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-only.png" alt="Vio Flip" className="h-9 w-9 rounded-xl" />
        <span className="leading-none">
          <span className="font-display block text-[1.35rem] font-black italic tracking-tight text-ink">
            Vio Flip
          </span>
          <span className="mt-0.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
            Admin
          </span>
        </span>
      </Link>
      <nav className="mt-4 flex-1 overflow-y-auto px-3 pb-4">
        {sections.map((section) => (
          <div key={section.section} className="mt-4 first:mt-0">
            <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-ink/40">
              {section.section}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const base = item.href.split("?")[0];
                const itemView = item.href.includes("view=withdrawals")
                  ? "withdrawals"
                  : null;
                const isActive = item.exact
                  ? pathname === item.href
                  : pathname === base &&
                    (itemView ? view === itemView : view !== "withdrawals");
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-semibold transition ${
                        isActive
                          ? "bg-gradient-to-r from-brand to-[#5EA7FD] text-white shadow-sm"
                          : "text-ink/70 hover:bg-brandsoft hover:text-ink"
                      }`}
                    >
                      <span className="h-5 w-5 shrink-0 [&>svg]:h-5 [&>svg]:w-5">
                        {item.icon({ className: "h-5 w-5" })}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.badge ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            isActive ? "bg-white/25 text-white" : "bg-coral/10 text-coral"
                          }`}
                        >
                          {item.badge > 99 ? "99+" : item.badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-line px-5 py-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-semibold text-ink/70 hover:text-brand"
        >
          <IconEye className="h-5 w-5" /> View site
        </Link>
        <Link
          href="/api/auth/signout"
          className="mt-2 flex items-center gap-2 text-sm font-semibold text-ink/70 hover:text-coral"
        >
          <IconAlert className="h-5 w-5" /> Sign out
        </Link>
      </div>
    </div>
  );
}

export function AdminShell({
  counts,
  email,
  children,
}: {
  counts: AdminNavCounts;
  email: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams?.get("view") ?? null;
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-[calc(100vh-10rem)] items-start gap-6">
      {/* Desktop rail */}
      <aside className="sticky top-24 hidden h-[calc(100vh-7rem)] w-[264px] shrink-0 overflow-hidden rounded-[32px] border border-line bg-white lg:block">
        <SidebarContent counts={counts} pathname={pathname ?? "/admin"} view={view} />
      </aside>
      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close menu"
            className="absolute inset-0 bg-black/50"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] overflow-hidden rounded-r-[32px] bg-white shadow-xl">
            <SidebarContent
              counts={counts}
              pathname={pathname ?? "/admin"}
              view={view}
              onNavigate={() => setOpen(false)}
            />
          </aside>
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-bold text-ink"
          >
            <IconGrid className="h-5 w-5" /> Menu
          </button>
          <span className="min-w-0 truncate text-xs font-semibold text-ink/50">
            {email}
          </span>
        </div>
        <div className="hidden justify-end lg:flex">
          <span className="truncate text-xs font-semibold text-ink/50">{email}</span>
        </div>
        {children}
      </div>
    </div>
  );
}
