import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SessionProvider from "@/components/SessionProvider";
import { getPrisma, withDbTimeout } from "@/lib/db";
import { getAllSettings, isMaintenanceMode } from "@/lib/admin";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Vio Flip — Buy & sell social accounts",
  description: "Buy and sell social accounts with escrow protection.",
  icons: { icon: "/favicon.ico" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Maintenance mode (2026-12-01): the admin setting existed but nothing
  // enforced it. When on, non-admin visitors see a maintenance notice;
  // admins still see the site so they can turn it off. No DB configured
  // means maintenance is off (getPrisma() returns null) — never blocks.
  // Timeout guard (2026-12-01): getAllSettings() has no timeout of its
  // own, and it runs on EVERY dynamic page render — a hung DB call here
  // stalled the whole page (60-90s then a proxy 307). The 5s cap means a
  // slow DB degrades to "maintenance off" instead of hanging the page;
  // the pages and footer already have their own withDbTimeout guards.
  let maintenance = false;
  try {
    if (getPrisma()) {
      const loaded = await withDbTimeout(
        Promise.all([getAllSettings(), getCurrentUser()]),
        5000
      );
      const settings = loaded?.[0] ?? {};
      const user = loaded?.[1] ?? null;
      maintenance = isMaintenanceMode(settings) && user?.role !== "admin";
    }
  } catch {
    maintenance = false;
  }

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700&family=Urbanist:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white font-sans text-ink antialiased">
        <SessionProvider>
          <Header />
          {/* pt clears the fixed floating pill header (top gap + 64px pill). */}
          <main className="w-full px-4 pb-16 pt-24 sm:px-6 lg:px-8">
            {maintenance ? (
              <div className="mx-auto max-w-lg pt-24 text-center">
                <h1 className="">Vio Flip is under maintenance</h1>
                <p className="mt-3 text-base text-gray-500">
                  We will be back shortly.
                </p>
              </div>
            ) : (
              children
            )}
          </main>
          <Footer />
        </SessionProvider>
      </body>
    </html>
  );
}
