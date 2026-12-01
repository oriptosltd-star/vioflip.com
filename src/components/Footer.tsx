import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="grid w-full gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Image src="/logo-vio-flip-dark.png" alt="Vio Flip" width={150} height={40} className="h-9 w-auto" />
          <p className="mt-3 text-sm text-gray-400">Buy &amp; sell social accounts. Escrow protected.</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold">Marketplace</p>
          <ul className="space-y-2 text-sm text-gray-400">
            <li><Link href="/marketplace" className="text-gray-400 hover:text-white">Browse</Link></li>
            <li><Link href="/sell" className="text-gray-400 hover:text-white">Sell an account</Link></li>
            <li><Link href="/fees" className="text-gray-400 hover:text-white">Fees</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold">Account</p>
          <ul className="space-y-2 text-sm text-gray-400">
            <li><Link href="/dashboard" className="text-gray-400 hover:text-white">Dashboard</Link></li>
            <li><Link href="/orders" className="text-gray-400 hover:text-white">Orders</Link></li>
            <li><Link href="/wallet" className="text-gray-400 hover:text-white">Wallet</Link></li>
            <li><Link href="/messages" className="text-gray-400 hover:text-white">Messages</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold">Support</p>
          <ul className="space-y-2 text-sm text-gray-400">
            <li><Link href="/how-it-works" className="text-gray-400 hover:text-white">How it works</Link></li>
            <li><Link href="/help" className="text-gray-400 hover:text-white">Help</Link></li>
            <li><Link href="/terms" className="text-gray-400 hover:text-white">Terms</Link></li>
            <li><Link href="/privacy" className="text-gray-400 hover:text-white">Privacy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="w-full px-4 py-4 text-xs text-gray-500 sm:px-6 lg:px-8">
          © 2026 Vio Flip. Escrow protected. Disputes handled 24/7.
        </p>
      </div>
    </footer>
  );
}
