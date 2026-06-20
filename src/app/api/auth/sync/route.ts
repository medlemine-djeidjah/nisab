import { NextResponse } from "next/server";
import PocketBase from "pocketbase";

import { setAuthCookie } from "@/lib/pb/server";

const PB_URL = process.env.POCKETBASE_URL ?? "http://127.0.0.1:8090";

/**
 * Sync a browser-side OAuth2 auth result into the server httpOnly cookie.
 * The client sends its freshly-issued token; we verify it with authRefresh
 * before trusting it, then persist it as the session cookie.
 */
export async function POST(request: Request) {
  let token: string;
  let record: Record<string, unknown> | null;

  try {
    const body = (await request.json()) as {
      token?: string;
      record?: Record<string, unknown> | null;
    };
    token = body.token ?? "";
    record = body.record ?? null;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (!token) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 });
  }

  const pb = new PocketBase(PB_URL);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pb.authStore.save(token, record as any);

  try {
    await pb.collection("users").authRefresh();
  } catch {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  await setAuthCookie(pb);
  return NextResponse.json({ ok: true });
}
