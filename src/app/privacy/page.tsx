export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pt-6">
      <h1 className="text-3xl">Privacy</h1>
      <section className="space-y-3 text-sm leading-relaxed text-gray-700">
        <p><strong className="text-ink">1. Data we keep.</strong> Account details, listings, orders, wallet transactions, chats and reviews needed to run the marketplace.</p>
        <p><strong className="text-ink">2. ID verification.</strong> ID checks run through Didit. We store the verification status, not your ID documents.</p>
        <p><strong className="text-ink">3. Handover data.</strong> Handover credentials are encrypted and visible only to the buyer and support, never in chat.</p>
        <p><strong className="text-ink">4. Chat masking.</strong> Phone numbers, emails, messenger handles and outside payment details are hidden in chat.</p>
        <p><strong className="text-ink">5. Sharing.</strong> We do not sell your data. Payment providers receive only what is needed to process a payment.</p>
        <p><strong className="text-ink">6. Your choices.</strong> You can edit your profile, change notification preferences, and ask support to close your account.</p>
      </section>
    </div>
  );
}
