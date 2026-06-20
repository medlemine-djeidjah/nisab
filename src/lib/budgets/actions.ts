"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ClientResponseError } from "pocketbase";

import { EXPENSE_CATEGORIES } from "@/lib/finance/categories";
import { createServerClient } from "@/lib/pb/server";

export type BudgetState = { error: string } | null;

function requireUser(pb: Awaited<ReturnType<typeof createServerClient>>) {
  if (!pb.authStore.isValid || !pb.authStore.record) redirect("/login");
  return pb.authStore.record!.id;
}

export async function createBudgetAction(
  _prev: BudgetState,
  formData: FormData,
): Promise<BudgetState> {
  const pb = await createServerClient();
  const userId = requireUser(pb);

  const category = String(formData.get("category") ?? "");
  const monthlyLimit = Number(formData.get("monthlyLimit") ?? 0);

  if (!(EXPENSE_CATEGORIES as readonly string[]).includes(category)) {
    return { error: "Pick a valid category." };
  }
  if (!monthlyLimit || monthlyLimit <= 0) {
    return { error: "Enter a monthly limit greater than zero." };
  }

  const data = { user: userId, category, monthlyLimit, period: "monthly" };

  try {
    // One budget per category — update the existing one if present.
    const existing = await pb
      .collection("budgets")
      .getFirstListItem(`user = "${userId}" && category = "${category}"`)
      .catch(() => null);
    if (existing) {
      await pb.collection("budgets").update(existing.id, data);
    } else {
      await pb.collection("budgets").create(data);
    }
  } catch (err) {
    const msg =
      err instanceof ClientResponseError
        ? err.response?.message || err.message
        : "Could not save budget.";
    return { error: msg };
  }

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  return null;
}

export async function deleteBudgetAction(formData: FormData): Promise<void> {
  const pb = await createServerClient();
  requireUser(pb);
  const id = String(formData.get("id") ?? "");
  if (id) {
    await pb
      .collection("budgets")
      .delete(id)
      .catch(() => null);
  }
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
}
