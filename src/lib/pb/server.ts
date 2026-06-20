import "server-only";

import PocketBase, { type RecordModel } from "pocketbase";
import { cookies } from "next/headers";

import { AUTH_COOKIE } from "./constants";

const PB_URL = process.env.POCKETBASE_URL ?? "http://127.0.0.1:8090";

/**
 * Per-request PocketBase client authenticated AS the currently logged-in user
 * (rehydrated from the httpOnly auth cookie). Reads/writes through this client
 * are subject to the collection API rules, giving us row-level isolation.
 */
export async function createServerClient(): Promise<PocketBase> {
  const pb = new PocketBase(PB_URL);
  const cookieStore = await cookies();
  const raw = cookieStore.get(AUTH_COOKIE)?.value;

  if (raw) {
    try {
      const { token, record } = JSON.parse(raw) as {
        token: string;
        record: RecordModel | null;
      };
      pb.authStore.save(token, record);
    } catch {
      pb.authStore.clear();
    }
  }

  return pb;
}

/** The current authenticated user record, or null. */
export async function getCurrentUser(): Promise<RecordModel | null> {
  const pb = await createServerClient();
  return pb.authStore.isValid ? pb.authStore.record : null;
}

/**
 * Privileged superuser client for server-only operations that must bypass the
 * per-user API rules (migrations checks, cross-user reads, system writes).
 * NEVER import this into a client component.
 */
export async function createAdminClient(): Promise<PocketBase> {
  const pb = new PocketBase(PB_URL);
  const email = process.env.POCKETBASE_ADMIN_EMAIL;
  const password = process.env.POCKETBASE_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "POCKETBASE_ADMIN_EMAIL / POCKETBASE_ADMIN_PASSWORD are not set",
    );
  }

  await pb.collection("_superusers").authWithPassword(email, password);
  return pb;
}

/** Persist a PocketBase auth state into the httpOnly cookie (after login/signup). */
export async function setAuthCookie(pb: PocketBase): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(
    AUTH_COOKIE,
    JSON.stringify({ token: pb.authStore.token, record: pb.authStore.record }),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
  );
}

/** Remove the auth cookie (logout). */
export async function clearAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE);
}
