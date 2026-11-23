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
    <div className="mx-auto max-w-2xl space-y-8 pt-6">
      <h1 className="text-3xl">How it works</h1>
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <EscrowSteps current="none" />
      </div>
      <ol className="space-y-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="font-bold text-ink">{i + 1}. {s.title}</p>
            <p className="mt-1 text-sm text-gray-600">{s.text}</p>
          </li>
        ))}
      </ol>
      <div className="rounded-2xl bg-ink p-6 text-white">
        <p className="text-lg font-black italic">14-day cover</p>
        <p className="mt-1 text-sm text-gray-300">Claims in window only, with evidence. No delivery = automatic refund.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button href="/marketplace">Browse marketplace</Button>
        <Button href="/sell" variant="outline">Sell an account</Button>
      </div>
    </div>
  );
}
