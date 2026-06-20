"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ClientResponseError } from "pocketbase";

import { ACCOUNT_TYPES, type AccountType } from "@/lib/finance/categories";
import { createServerClient } from "@/lib/pb/server";

export type AccountState = { error: string } | null;

function requireUser(pb: Awaited<ReturnType<typeof createServerClient>>) {
  if (!pb.authStore.isValid || !pb.authStore.record) redirect("/login");
  return pb.authStore.record!.id;
}

export async function createAccountAction(
  _prev: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const pb = await createServerClient();
  const userId = requireUser(pb);

  const name = String(formData.get("name") ?? "").trim();
  const typeRaw = String(formData.get("type") ?? "cash");
  const type: AccountType = (ACCOUNT_TYPES as readonly string[]).includes(typeRaw)
    ? (typeRaw as AccountType)
    : "cash";

  if (!name) return { error: "Account name is required." };

  try {
    await pb.collection("accounts").create({
      user: userId,
      name,
      type,
      balance: Number(formData.get("balance") ?? 0) || 0,
      currency: String(formData.get("currency") ?? "").trim().toUpperCase(),
    });
  } catch (err) {
    return { error: toMessage(err, "Could not create account.") };
  }

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  return null;
}

export async function deleteAccountAction(formData: FormData): Promise<void> {
  const pb = await createServerClient();
  requireUser(pb);
  const id = String(formData.get("id") ?? "");
  if (id) {
    await pb
      .collection("accounts")
      .delete(id)
      .catch(() => null);
  }
  revalidatePath("/accounts");
  revalidatePath("/dashboard");
}

function toMessage(err: unknown, fallback: string): string {
  if (err instanceof ClientResponseError) {
    return err.response?.message || err.message || fallback;
  }
  return fallback;
}
