import { ESCROW_STEPS, type EscrowStep } from "@/lib/escrow";

const LABELS: Record<EscrowStep, string> = {
  paid: "Paid",
  delivering: "Delivering",
  confirming: "Confirming",
  safety_review: "Safety review",
  paid_out: "Paid out",
};

/** 5-step escrow tracker. `current="none"` renders all steps neutral (marketing use). */
export default function EscrowSteps({
  current,
}: {
  current: EscrowStep | "none";
}) {
  const currentIdx = current === "none" ? -1 : ESCROW_STEPS.indexOf(current);
  return (
    <ol className="flex flex-col gap-0 sm:flex-row sm:items-start">
      {ESCROW_STEPS.map((step, i) => {
        const done = currentIdx >= 0 && i < currentIdx;
        const active = i === currentIdx;
        return (
          <li key={step} className="flex flex-1 items-start gap-3 sm:flex-col sm:gap-2">
            <div className="flex items-center gap-3 sm:w-full">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                  done
                    ? "bg-brand text-white"
                    : active
                      ? "bg-coral text-white"
                      : "bg-gray-100 text-gray-500"
                }`}
              >
                {done ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              <span className="hidden h-0.5 flex-1 bg-gray-200 sm:block" aria-hidden />
            </div>
            <span className={`pb-4 text-sm font-bold sm:pb-0 ${active ? "text-coral" : done ? "text-brand" : "text-gray-500"}`}>
              {LABELS[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
