import { trustLabel } from "@/lib/format";

const TONES: Record<string, string> = {
  new: "bg-gray-100 text-gray-700",
  verified: "bg-brandsoft text-brand",
  trusted: "bg-ink text-white",
  elite: "bg-[#FDECEA] text-coral",
};

export default function TrustBadge({ level }: { level: string }) {
  const tone = TONES[level] ?? TONES.new;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${tone}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/ui/ui-trust.svg" alt="" className="h-3.5 w-3.5" />
      {trustLabel(level)}
    </span>
  );
}
