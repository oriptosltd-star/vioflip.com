import EscrowSteps from "@/components/EscrowSteps";
import TicketForm from "@/components/TicketForm";
import { IconPlus } from "@/components/icons";

export const dynamic = "force-dynamic";

const STEPS: { title: string; text: string }[] = [
  { title: "1. Buy", text: "Pay price + buyer fee into escrow." },
  { title: "2. Seller delivers", text: "Credentials in the Secure Handover box, never in chat. 3 days." },
  { title: "3. Buyer checks", text: "Log in, change password and recovery details. 3 days." },
  { title: "4. Safety review", text: "Vio Flip final check after you confirm." },
  { title: "5. Seller paid", text: "Released to the seller wallet. YouTube: +7 day hold." },
];

const FAQS: { q: string; a: string }[] = [
  { q: "How does escrow work?", a: "You pay into escrow, the seller delivers, you check the account for 3 days, then funds are released. No delivery means an automatic refund." },
  { q: "What are the fees?", a: "Listing, top up and withdraw are free. A fee applies only when a deal completes — see the Fees page for the rate per trust level." },
  { q: "What is KYC / trust levels?", a: "New sellers start unverified. Email + ID checks unlock Verified; completed deals and reviews unlock Trusted and Elite, with lower fees." },
  { q: "How do I pay?", a: "Pay from your Vio Flip wallet balance. Top up first, then checkout — the amount is held in escrow until you confirm." },
  { q: "What if the account is not as described?", a: "Open a dispute within the 14-day cover window with evidence. Disputes are handled 24/7. Never pay a seller directly — off-platform payments have no cover." },
  { q: "How long does delivery take?", a: "Sellers have 3 days to deliver. Buyers then have 3 days to check. YouTube transfers add a 7-day hold for primary-owner transfer." },
];

export default function HelpPage() {
  return (
    <div className="w-full space-y-16 pt-6 sm:space-y-20">
      <header>
        <h1>
          <span className="text-ink/40">Help.</span> Escrow, fees, KYC — answered.
        </h1>
      </header>

      <section className="vf-card p-6 sm:p-8">
        <h2 className="mb-6 !text-[2rem] sm:!text-4xl">Guide</h2>
        <EscrowSteps current="none" />
        <ul className="mt-6 space-y-3">
          {STEPS.map((s) => (
            <li key={s.title} className="text-base">
              <span className="font-semibold text-ink">{s.title}. </span>
              <span className="text-gray-600">{s.text}</span>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-base text-gray-600">
          Cover: 14 days from delivery. Disputes handled 24/7. Never pay a seller directly.
        </p>
      </section>

      {/* FAQ — dark rounded panel, radius 48px (Flexy pattern). */}
      <section className="vf-dark vf-faq rounded-[48px] p-6 sm:p-10">
        <h2 className="mb-8 !text-white">
          <span className="text-white/50">Questions.</span> Straight answers.
        </h2>
        <div className="divide-y divide-white/10 border-y border-white/10">
          {FAQS.map((f) => (
            <details key={f.q} className="py-5">
              <summary className="flex items-center justify-between gap-4 text-lg font-medium text-white sm:text-xl">
                {f.q}
                <span className="vf-faq-plus flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 text-white">
                  <IconPlus className="h-5 w-5" />
                </span>
              </summary>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/60">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <TicketForm />
    </div>
  );
}
