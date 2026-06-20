"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ClientResponseError } from "pocketbase";

import { categorizeExpenses } from "@/lib/ai/categorize";
import { createServerClient } from "@/lib/pb/server";
import type { Transaction } from "@/lib/data/types";

export type TransactionState = { error: string } | null;
export type CategorizeState = { ok?: number; error?: string } | null;

function requireUser(pb: Awaited<ReturnType<typeof createServerClient>>) {
  if (!pb.authStore.isValid || !pb.authStore.record) redirect("/login");
  return pb.authStore.record!.id;
}

export async function createTransactionAction(
  _prev: TransactionState,
  formData: FormData,
): Promise<TransactionState> {
  const pb = await createServerClient();
  const userId = requireUser(pb);

  const amount = Number(formData.get("amount") ?? 0);
  const direction = formData.get("direction") === "income" ? "income" : "expense";

  if (!amount || amount <= 0) {
    return { error: "Enter an amount greater than zero." };
  }

  const receipt = formData.get("receipt");
  const hasReceipt = receipt instanceof File && receipt.size > 0;

  const data: Record<string, unknown> = {
    user: userId,
    account: String(formData.get("account") ?? "") || null,
    date: String(formData.get("date") ?? "") || new Date().toISOString(),
    amount,
    direction,
    category: String(formData.get("category") ?? "").trim(),
    merchant: String(formData.get("merchant") ?? "").trim(),
    note: String(formData.get("note") ?? "").trim(),
    source: hasReceipt ? "receipt" : "manual",
    aiCategorized: false,
  };
  if (hasReceipt) data.receipt = receipt;

  try {
    await pb.collection("transactions").create(data);
  } catch (err) {
    return { error: toMessage(err, "Could not save transaction.") };
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  return null;
}

export async function deleteTransactionAction(formData: FormData): Promise<void> {
  const pb = await createServerClient();
  requireUser(pb);
  const id = String(formData.get("id") ?? "");
  if (id) {
    await pb
      .collection("transactions")
      .delete(id)
      .catch(() => null);
  }
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}

/** AI feature #1 — batch-categorize the user's uncategorized expenses. */
export async function categorizeAction(
  _prev: CategorizeState,
): Promise<CategorizeState> {
  const pb = await createServerClient();
  requireUser(pb);

  let uncategorized: Transaction[];
  try {
    uncategorized = (await pb.collection("transactions").getFullList({
      filter: 'direction = "expense" && category = ""',
    })) as unknown as Transaction[];
  } catch (err) {
    return { error: toMessage(err, "Could not load transactions.") };
  }

  if (uncategorized.length === 0) return { ok: 0 };

  let results;
  try {
    results = await categorizeExpenses(
      uncategorized.map((t) => ({
        id: t.id,
        merchant: t.merchant,
        note: t.note,
        amount: t.amount,
      })),
    );
  } catch (err) {
    return { error: toMessage(err, "Categorization failed. Check GEMINI_API_KEY.") };
  }

  let updated = 0;
  for (const r of results) {
    try {
      await pb
        .collection("transactions")
        .update(r.id, { category: r.category, aiCategorized: true });
      updated += 1;
    } catch {
      // skip individual failures
    }
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  return { ok: updated };
}

function toMessage(err: unknown, fallback: string): string {
  if (err instanceof ClientResponseError) {
    return err.response?.message || err.message || fallback;
  }
  return fallback;
}
