import PocketBase from "pocketbase";

const PB_URL =
  process.env.NEXT_PUBLIC_POCKETBASE_URL ?? "http://127.0.0.1:8090";

/**
 * Browser-side PocketBase client. Use for client-only flows such as OAuth2
 * redirect handling and realtime subscriptions. Privileged reads/writes stay
 * on the server (see ./server.ts).
 */
export function createBrowserClient(): PocketBase {
  return new PocketBase(PB_URL);
}
