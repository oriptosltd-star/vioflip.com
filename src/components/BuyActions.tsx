"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";

export default function BuyActions({
  listingId,
  isOwner,
}: {
  listingId: string;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startChat = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/listings/${listingId}/chat`, { method: "POST" });
      const json = (await res.json()) as { data?: { id?: string }; error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message ?? "Could not start chat");
      const chatId = json.data?.id;
      router.push(chatId ? `/messages?chat=${chatId}` : "/messages");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start chat");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-2">
        {isOwner ? (
          <Button href="/dashboard" variant="dark">Manage listing</Button>
        ) : (
          <Button href={`/checkout/${listingId}`}>Buy now</Button>
        )}
        <Button variant="outline" onClick={startChat} disabled={busy || isOwner}>
          {busy ? "Starting…" : "Chat with seller"}
        </Button>
      </div>
      {error ? <p className="mt-2 text-sm text-coral">{error}</p> : null}
      <p className="mt-3 text-xs text-gray-500">Escrow protected. Funds locked until you confirm.</p>
    </div>
  );
}
