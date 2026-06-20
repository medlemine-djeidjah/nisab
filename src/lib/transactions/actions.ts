"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ClientResponseError } from "pocketbase";

import { categorizeExpenses } from "@/lib/ai/categorize";
import { parseTransactionsCsv } from "@/lib/finance/csv";
import { createServerClient } from "@/lib/pb/server";
import type { Transaction } from "@/lib/data/types";

export type TransactionState = { error: string } | null;
export type CategorizeState = { ok?: number; error?: string } | null;
export type ImportState =
  | { imported: number; skipped: number; error?: string }
  | { error: string }
  | null;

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

/** Import transactions from an uploaded CSV (parsed + validated in-app). */
export async function importTransactionsCsvAction(
  _prev: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const pb = await createServerClient();
  const userId = requireUser(pb);

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a CSV file to import." };
  }
  if (file.size > 2_000_000) {
    return { error: "File too large (max 2 MB)." };
  }

  const account = String(formData.get("account") ?? "") || null;

  let parsed;
  try {
    parsed = parseTransactionsCsv(await file.text());
  } catch {
    return { error: "Could not read the CSV file." };
  }

  if (parsed.rows.length === 0) {
    return {
      error: parsed.errors[0] ?? "No valid rows found in the CSV.",
    };
  }

  let imported = 0;
  for (const row of parsed.rows) {
    try {
      await pb.collection("transactions").create({
        user: userId,
        account,
        date: row.date || new Date().toISOString(),
        amount: row.amount,
        direction: row.direction,
        category: row.category,
        merchant: row.merchant,
        note: row.note,
        source: "csv",
        aiCategorized: false,
      });
      imported += 1;
    } catch {
      // skip individual row failures
    }
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  const skipped = parsed.rows.length - imported + parsed.errors.length;
  return { imported, skipped };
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
