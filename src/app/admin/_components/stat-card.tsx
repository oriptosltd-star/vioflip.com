// Panze-style stat card: soft pastel gradient background, white icon chip,
// label + big value. Colours stay on Vio Flip's palette (blue / coral / ink
// tints + soft green/amber/violet accents). Real values only — the caller
// passes the number; an empty state shows 0, never an invented figure.
import Link from "next/link";
import type { ReactNode } from "react";

const TINTS: Record<string, string> = {
  blue: "from-[#EAF3FF] via-[#F2F8FF] to-white",
  coral: "from-[#FDECEA] via-[#FFF4F2] to-white",
  green: "from-[#E9F9EF] via-[#F2FCF5] to-white",
  amber: "from-[#FFF7E0] via-[#FFFBEF] to-white",
  violet: "from-[#F1EDFF] via-[#F7F4FF] to-white",
  teal: "from-[#E6F7F5] via-[#F0FBF9] to-white",
  grey: "from-[#F4F6F8] via-[#F8FAFB] to-white",
  pink: "from-[#FDEFF5] via-[#FFF5F9] to-white",
};

const ICON_TINTS: Record<string, string> = {
  blue: "text-brand",
  coral: "text-coral",
  green: "text-green-600",
  amber: "text-amber-600",
  violet: "text-violet-600",
  teal: "text-teal-600",
  grey: "text-ink/70",
  pink: "text-pink-600",
};

export function StatCard({
  label,
  value,
  sub,
  href,
  tint = "blue",
  icon,
}: {
  label: string;
  value: string;
  sub?: string;
  href?: string;
  tint?: keyof typeof TINTS;
  icon: ReactNode;
}) {
  const inner = (
    <>
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm [&>svg]:h-6 [&>svg]:w-6">
          <span className={ICON_TINTS[tint]}>{icon}</span>
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-ink/60">
            {label}
          </span>
          <span className="mt-0.5 block truncate text-[1.65rem] font-bold leading-tight text-ink">
            {value}
          </span>
        </span>
      </div>
      {sub ? <p className="mt-2 text-xs font-semibold text-ink/45">{sub}</p> : null}
    </>
  );
  const cls = `block rounded-[32px] border border-line bg-gradient-to-br p-5 ${TINTS[tint]}`;
  return href ? (
    <Link href={href} className={`${cls} transition hover:shadow-sm`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
