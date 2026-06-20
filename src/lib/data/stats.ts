import "server-only";

import { createServerClient } from "@/lib/pb/server";
import type { Transaction } from "./types";

export interface MonthPoint {
  month: string; // "YYYY-MM"
  label: string; // "Jun"
  income: number;
  expense: number;
}

export interface CategorySlice {
  category: string;
  amount: number;
}

export interface Overview {
  monthIncome: number;
  monthExpense: number;
  monthSurplus: number;
  totalIncome: number;
  totalExpense: number;
  monthly: MonthPoint[];
  expenseByCategory: CategorySlice[];
  uncategorizedCount: number;
}

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function txDate(t: Transaction): Date {
  return new Date(t.date || t.created);
}

export async function getOverview(): Promise<Overview> {
  const pb = await createServerClient();
  const txns = (await pb
    .collection("transactions")
    .getFullList({ sort: "-date" })) as unknown as Transaction[];

  const now = new Date();
  const thisMonth = monthKey(now);

  // Last 6 months scaffold (so the trend chart shows empty months too).
  const monthly: MonthPoint[] = [];
  const index = new Map<string, MonthPoint>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const point: MonthPoint = {
      month: monthKey(d),
      label: d.toLocaleString("en", { month: "short" }),
      income: 0,
      expense: 0,
    };
    monthly.push(point);
    index.set(point.month, point);
  }

  let monthIncome = 0;
  let monthExpense = 0;
  let totalIncome = 0;
  let totalExpense = 0;
  let uncategorizedCount = 0;
  const byCategory = new Map<string, number>();

  for (const t of txns) {
    const isIncome = t.direction === "income";
    if (isIncome) totalIncome += t.amount;
    else totalExpense += t.amount;

    const key = monthKey(txDate(t));
    const point = index.get(key);
    if (point) {
      if (isIncome) point.income += t.amount;
      else point.expense += t.amount;
    }

    if (key === thisMonth) {
      if (isIncome) monthIncome += t.amount;
      else monthExpense += t.amount;
    }

    if (!isIncome && key === thisMonth) {
      const cat = t.category || "other";
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + t.amount);
    }

    if (!isIncome && !t.category) uncategorizedCount += 1;
  }

  const expenseByCategory = [...byCategory.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  return {
    monthIncome,
    monthExpense,
    monthSurplus: monthIncome - monthExpense,
    totalIncome,
    totalExpense,
    monthly,
    expenseByCategory,
    uncategorizedCount,
  };
}
