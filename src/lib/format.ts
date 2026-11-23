export function formatUSD(cents: number): string {
  return (
    "$" +
    (cents / 100).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function formatCompact(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n);
}

/** Short countdown, e.g. "2d 5h left" or "Expired". Null when no deadline. */
export function timeLeft(deadline: Date | string | null | undefined): string | null {
  if (!deadline) return null;
  const ms = new Date(deadline).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  if (days > 0) return `${days}d ${hours}h left`;
  const mins = Math.floor((ms % 3_600_000) / 60_000);
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}

const KNOWN_CATEGORY_ICONS = [
  "facebook",
  "youtube",
  "tiktok",
  "instagram",
  "x",
  "telegram",
  "gmail",
];

export function categoryIcon(slug: string): string {
  return KNOWN_CATEGORY_ICONS.includes(slug)
    ? `/icons/category/category-${slug}.svg`
    : "/icon-only.svg";
}

export function trustLabel(level: string): string {
  return level.charAt(0).toUpperCase() + level.slice(1);
}

export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}
