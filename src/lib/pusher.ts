// Pusher server client. Source: CONTRACTS.md §3.
// Dev-safe: pusherServer() returns null when Pusher env is missing, and
// trigger() no-ops in that case (and never throws on a publish failure).

import Pusher from "pusher";

let instance: Pusher | null | undefined;

export function pusherServer(): Pusher | null {
  if (instance !== undefined) return instance;
  const { PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER } =
    process.env;
  if (!PUSHER_APP_ID || !PUSHER_KEY || !PUSHER_SECRET || !PUSHER_CLUSTER) {
    instance = null;
    return null;
  }
  instance = new Pusher({
    appId: PUSHER_APP_ID,
    key: PUSHER_KEY,
    secret: PUSHER_SECRET,
    cluster: PUSHER_CLUSTER,
    useTLS: true,
  });
  return instance;
}

export async function trigger(
  channel: string,
  event: string,
  data: unknown,
): Promise<void> {
  const pusher = pusherServer();
  if (!pusher) return;
  try {
    await pusher.trigger(channel, event, data);
  } catch {
    // Realtime is best-effort; never fail the request that triggered it.
  }
}
