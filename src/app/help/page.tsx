import EscrowSteps from "@/components/EscrowSteps";
import TicketForm from "@/components/TicketForm";

export const dynamic = "force-dynamic";

const STEPS: { title: string; text: string }[] = [
  { title: "1. Buy", text: "Pay price + buyer fee into escrow." },
  { title: "2. Seller delivers", text: "Credentials in the Secure Handover box, never in chat. 3 days." },
  { title: "3. Buyer checks", text: "Log in, change password and recovery details. 3 days." },
  { title: "4. Safety review", text: "Vio Flip final check after you confirm." },
  { title: "5. Seller paid", text: "Released to the seller wallet. YouTube: +7 day hold." },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8 pt-6">
      <h1 className="text-3xl">Help</h1>
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-xl">Guide</h2>
        <EscrowSteps current="none" />
        <ul className="mt-5 space-y-3">
          {STEPS.map((s) => (
            <li key={s.title} className="text-sm">
              <span className="font-bold text-ink">{s.title}. </span>
              <span className="text-gray-600">{s.text}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-gray-600">
          Cover: 14 days from delivery. Disputes handled 24/7. Never pay a seller directly.
        </p>
      </section>
      <TicketForm />
    </div>
  );
}
