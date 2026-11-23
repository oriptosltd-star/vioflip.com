import { Suspense } from "react";
import MessagesShell from "@/components/MessagesShell";

export const dynamic = "force-dynamic";

export default function MessagesPage() {
  return (
    <div className="space-y-6 pt-6">
      <h1 className="text-3xl">Messages</h1>
      <Suspense fallback={<p className="py-12 text-center text-sm text-gray-500">Loading…</p>}>
        <MessagesShell />
      </Suspense>
    </div>
  );
}
