export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pt-6">
      <h1 className="text-3xl">Terms</h1>
      <section className="space-y-3 text-sm leading-relaxed text-gray-700">
        <p><strong className="text-ink">1. Escrow.</strong> All deals go through Vio Flip escrow. Buyer funds are locked until the buyer confirms or the deal is resolved.</p>
        <p><strong className="text-ink">2. Delivery.</strong> Seller has 3 days to deliver. No delivery means an automatic refund to the buyer.</p>
        <p><strong className="text-ink">3. Buyer check.</strong> Buyer has 3 days after delivery to check control and confirm. YouTube primary-owner transfer adds a 7-day hold.</p>
        <p><strong className="text-ink">4. Cover.</strong> 14-day cover from delivery for never-delivered, no-access, or not-as-described claims, with evidence.</p>
        <p><strong className="text-ink">5. Disputes.</strong> Report a problem before confirming. Funds stay locked while support reviews. Disputes handled 24/7.</p>
        <p><strong className="text-ink">6. Off-platform deals.</strong> Deals outside Vio Flip are not covered. Never pay a seller directly.</p>
        <p><strong className="text-ink">7. Fees.</strong> Listing, top up and withdraw are free. Seller 3–5% and buyer 3–4% by trust level, only on completed deals.</p>
        <p><strong className="text-ink">8. Accounts.</strong> Sellers must own the account they list and prove ownership when asked. Banned or stolen accounts are removed.</p>
      </section>
    </div>
  );
}
