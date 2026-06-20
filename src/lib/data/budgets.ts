import "server-only";

import { createServerClient } from "@/lib/pb/server";
import type { Budget, BudgetStatus, Transaction } from "./types";

function thisMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export async function listBudgets(): Promise<Budget[]> {
  const pb = await createServerClient();
  const records = await pb.collection("budgets").getFullList({ sort: "category" });
  return records as unknown as Budget[];
}

/** Budgets annotated with this month's spend in their category. */
export async function getBudgetStatuses(): Promise<BudgetStatus[]> {
  const pb = await createServerClient();
  const [budgets, txns] = await Promise.all([
    pb.collection("budgets").getFullList({ sort: "category" }),
    pb.collection("transactions").getFullList({
      filter: 'direction = "expense"',
      fields: "category,amount,date,created",
    }),
  ]);

  const month = thisMonthKey();
  const spentByCategory = new Map<string, number>();
  for (const t of txns as unknown as Transaction[]) {
    const key = new Date(t.date || t.created);
    const tkey = `${key.getFullYear()}-${String(key.getMonth() + 1).padStart(2, "0")}`;
    if (tkey !== month) continue;
    const cat = t.category || "other";
    spentByCategory.set(cat, (spentByCategory.get(cat) ?? 0) + t.amount);
  }

  return (budgets as unknown as Budget[]).map((b) => {
    const spent = spentByCategory.get(b.category) ?? 0;
    const ratio = b.monthlyLimit > 0 ? spent / b.monthlyLimit : 0;
    return { ...b, spent, ratio, over: b.monthlyLimit > 0 && spent > b.monthlyLimit };
  });
}
