import Link from "next/link";
import { FEES } from "@/lib/fees";

const REQUIREMENTS: Record<string, string> = {
  new: "Start here, no ID check yet",
  verified: "Email + ID checked",
  trusted: "5 completed deals, good reviews, account 14+ days old",
  elite: "20 deals, 10+ reviews, rating 4.7+, $10,000+ sales",
};

export default function FeesPage() {
  return (
    <div className="w-full space-y-12 pt-6">
      <header>
        <h1>
          <span className="text-ink/40">Fees.</span> Only when a deal completes.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-gray-600">Listing, top up and withdraw are free. Fee only when a deal completes.</p>
      </header>
      <div className="overflow-x-auto rounded-[32px] border border-line bg-white">
        <table className="w-full min-w-[560px] text-base">
          <thead>
            <tr className="bg-ink text-left text-white">
              <th className="px-6 py-4 font-semibold">Trust level</th>
              <th className="px-6 py-4 font-semibold">Seller</th>
              <th className="px-6 py-4 font-semibold">Buyer</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(FEES) as (keyof typeof FEES)[]).map((level) => (
              <tr key={level} className="border-t border-line">
                <td className="px-6 py-4">
                  <span className="block font-semibold capitalize text-ink">{level}</span>
                  <span className="block text-sm text-gray-500">{REQUIREMENTS[level]}</span>
                </td>
                <td className="px-6 py-4 font-semibold text-ink">{FEES[level].sellerPct}%</td>
                <td className="px-6 py-4 font-semibold text-ink">{FEES[level].buyerPct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="vf-card p-6 sm:p-8">
        <p className="text-lg font-medium text-ink">Example</p>
        <p className="mt-1 text-base text-gray-600">$100 listing, Trusted buyer = $103.50 total. Trusted seller receives $96.50.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/marketplace" className="rounded-full bg-brand px-6 py-3.5 text-base font-medium text-white hover:bg-[#0063d6]">Browse marketplace</Link>
          <Link href="/sell" className="rounded-full border border-line px-6 py-3.5 text-base font-medium text-ink hover:bg-gray-100">Sell an account</Link>
        </div>
      </div>
    </div>
  );
}
