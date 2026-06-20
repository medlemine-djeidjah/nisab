"use server";

import { redirect } from "next/navigation";
import PocketBase, { ClientResponseError } from "pocketbase";

import {
  clearAuthCookie,
  createAdminClient,
  setAuthCookie,
} from "@/lib/pb/server";

const PB_URL = process.env.POCKETBASE_URL ?? "http://127.0.0.1:8090";

export type AuthState = { error: string } | null;

function freshClient() {
  return new PocketBase(PB_URL);
}

export async function signupAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const passwordConfirm = String(formData.get("passwordConfirm") ?? "");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }
  if (password !== passwordConfirm) {
    return { error: "Passwords do not match." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  try {
    // Create the user with the privileged client so the `users` collection can
    // keep its create rule locked down (no public record creation).
    const admin = await createAdminClient();
    await admin.collection("users").create({
      email,
      password,
      passwordConfirm,
    });

    const pb = freshClient();
    await pb.collection("users").authWithPassword(email, password);
    await setAuthCookie(pb);
  } catch (err) {
    return { error: toMessage(err, "Could not create account.") };
  }

  redirect("/onboarding");
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const redirectTo = String(formData.get("redirect") ?? "/dashboard");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  try {
    const pb = freshClient();
    await pb.collection("users").authWithPassword(email, password);
    await setAuthCookie(pb);
  } catch (err) {
    return { error: toMessage(err, "Invalid email or password.") };
  }

  redirect(redirectTo.startsWith("/") ? redirectTo : "/dashboard");
}

export async function logoutAction(): Promise<void> {
  await clearAuthCookie();
  redirect("/login");
}

function toMessage(err: unknown, fallback: string): string {
  if (err instanceof ClientResponseError) {
    return err.response?.message || err.message || fallback;
  }
  return fallback;
}
