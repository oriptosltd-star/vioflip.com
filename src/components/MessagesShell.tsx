"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, EmptyState } from "@/components/ui";

interface ChatItem {
  id: string;
  listingId?: string | null;
  orderId?: string | null;
  title?: string | null;
  otherUsername?: string | null;
}

interface ChatMessageItem {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export default function MessagesShell() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("chat");
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [meId, setMeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [meRes, chatsRes] = await Promise.all([
          fetch("/api/v1/me"),
          fetch("/api/v1/me/chats"),
        ]);
        if (meRes.ok) {
          const me = (await meRes.json()) as { data?: { id?: string }; id?: string };
          setMeId(me.data?.id ?? me.id ?? null);
        }
        if (!chatsRes.ok) throw new Error("Chats unavailable");
        const json = (await chatsRes.json()) as { data?: ChatItem[] };
        setChats(Array.isArray(json.data) ? json.data : []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load chats");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const loadMessages = useCallback(async (chatId: string) => {
    try {
      const res = await fetch(`/api/v1/chats/${chatId}/messages`);
      if (!res.ok) return;
      const json = (await res.json()) as { data?: ChatMessageItem[] };
      setMessages(Array.isArray(json.data) ? json.data : []);
    } catch {
      /* keep current messages */
    }
  }, []);

  useEffect(() => {
    if (selectedId) void loadMessages(selectedId);
    else setMessages([]);
  }, [selectedId, loadMessages]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/v1/chats/${selectedId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim() }),
      });
      if (!res.ok) throw new Error("Could not send message");
      setDraft("");
      await loadMessages(selectedId);
    } catch {
      setError("Could not send message");
    } finally {
      setSending(false);
    }
  };

  if (loading) return <p className="py-12 text-center text-sm text-gray-500">Loading…</p>;
  if (error && chats.length === 0) {
    return <EmptyState title="No chats yet" hint={error} actionHref="/marketplace" actionLabel="Browse marketplace" />;
  }

  const selected = chats.find((c) => c.id === selectedId) ?? null;
  return (
    <div className="grid gap-4 md:grid-cols-[300px_1fr]">
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <p className="border-b border-gray-100 px-4 py-3 text-sm font-bold">Chats</p>
        {chats.length === 0 ? (
          <p className="px-4 py-6 text-sm text-gray-500">No chats yet.</p>
        ) : (
          <ul>
            {chats.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => router.push(`/messages?chat=${c.id}`)}
                  className={`block w-full px-4 py-3 text-left text-sm font-semibold hover:bg-gray-50 ${c.id === selectedId ? "bg-brandsoft text-brand" : "text-ink"}`}
                >
                  {c.otherUsername ?? c.title ?? `Chat ${c.id.slice(0, 8)}`}
                  {c.orderId ? <span className="block text-xs font-normal text-gray-500">Deal chat</span> : null}
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="border-t border-gray-100 px-4 py-3 text-xs text-gray-500">Contact details are hidden in chat.</p>
      </div>
      <div className="flex min-h-[480px] flex-col rounded-2xl border border-gray-100 bg-white shadow-sm">
        {selected ? (
          <>
            <p className="border-b border-gray-100 px-4 py-3 text-sm font-bold">
              {selected.otherUsername ?? selected.title ?? "Chat"}
            </p>
            <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
              {messages.length === 0 ? (
                <p className="text-sm text-gray-500">No messages yet.</p>
              ) : (
                messages.map((m) => {
                  const mine = meId !== null && m.senderId === meId;
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${mine ? "bg-brand text-white" : "bg-gray-100 text-ink"}`}>
                        {m.body}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <form onSubmit={send} className="flex gap-2 border-t border-gray-100 p-3">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Message…"
                className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand"
              />
              <Button type="submit" disabled={sending || !draft.trim()}>Send</Button>
            </form>
          </>
        ) : (
          <p className="flex flex-1 items-center justify-center px-4 text-sm text-gray-500">Select a chat.</p>
        )}
      </div>
    </div>
  );
}
