import { FEES } from "@/lib/fees";

const REQUIREMENTS: Record<string, string> = {
  new: "Start here, no ID check yet",
  verified: "Email + ID checked",
  trusted: "5 completed deals, good reviews, account 14+ days old",
  elite: "20 deals, 10+ reviews, rating 4.7+, $10,000+ sales",
};

export default function FeesPage() {
  return (
    <div className="w-full space-y-6 pt-6">
      <h1 className="text-3xl">Fees</h1>
      <p className="text-sm text-gray-600">Listing, top up and withdraw are free. Fee only when a deal completes.</p>
      <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="bg-ink text-left text-white">
              <th className="px-4 py-3 font-bold">Trust level</th>
              <th className="px-4 py-3 font-bold">Seller</th>
              <th className="px-4 py-3 font-bold">Buyer</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(FEES) as (keyof typeof FEES)[]).map((level) => (
              <tr key={level} className="border-t border-gray-100">
                <td className="px-4 py-3">
                  <span className="block font-bold capitalize text-ink">{level}</span>
                  <span className="block text-xs text-gray-500">{REQUIREMENTS[level]}</span>
                </td>
                <td className="px-4 py-3 font-bold">{FEES[level].sellerPct}%</td>
                <td className="px-4 py-3 font-bold">{FEES[level].buyerPct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-gray-600">Example: $100 listing, Trusted buyer = $103.50 total. Trusted seller receives $96.50.</p>
    </div>
  );
}
