import EscrowSteps from "@/components/EscrowSteps";
import { Button } from "@/components/ui";

const STEPS: { title: string; text: string }[] = [
  { title: "Paid into escrow", text: "Buyer pays price + buyer fee. Seller sees funds, cannot touch them." },
  { title: "Seller delivers", text: "Credentials in the Secure Handover box, never in chat. Pages and channels: buyer added as admin or owner, with screenshots. 3 days." },
  { title: "Buyer confirms", text: "Log in, change password, change recovery email and phone, check control. Press confirm. 3 days." },
  { title: "Safety review", text: "Vio Flip final check after confirmation." },
  { title: "Seller paid", text: "Released to the seller wallet. YouTube: 7-day hold for primary-owner transfer." },
];

export default function HowItWorksPage() {
  return (
    <div className="w-full space-y-12 pt-6">
      <header>
        <h1>
          <span className="text-ink/40">How it works.</span> Five steps, zero risk.
        </h1>
      </header>

      {/* Dark numbered process panel */}
      <section className="vf-dark rounded-[48px] p-6 sm:p-10">
        <EscrowSteps current="none" />
        <ol className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-5 lg:gap-6">
          {STEPS.map((s, i) => (
            <li key={s.title} className="border-t border-white/15 pt-5">
              <p className="text-5xl font-medium tracking-[-0.02em] text-white/30">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-4 text-xl font-semibold text-white">{s.title}</p>
              <p className="mt-2 text-base leading-relaxed text-white/60">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="vf-dark rounded-[32px] p-6 sm:p-8">
        <p className="text-xl font-semibold text-white">14-day cover</p>
        <p className="mt-1 text-base text-white/60">Claims in window only, with evidence. No delivery = automatic refund.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button href="/marketplace">Browse marketplace</Button>
        <Button href="/sell" variant="outline">Sell an account</Button>
      </div>
    </div>
  );
}
