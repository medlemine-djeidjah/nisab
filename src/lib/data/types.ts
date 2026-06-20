import type { AccountType } from "@/lib/finance/categories";

export interface Account {
  id: string;
  name: string;
  type: AccountType | "";
  /** Opening balance entered at creation. Current balance is computed. */
  balance: number;
  currency: string;
  created: string;
  updated: string;
}

export interface AccountWithBalance extends Account {
  /** Opening balance + Σincome − Σexpense across this account's transactions. */
  currentBalance: number;
}

export type Direction = "income" | "expense";
export type TransactionSource = "manual" | "csv" | "receipt";

export interface Transaction {
  id: string;
  account: string;
  date: string;
  amount: number;
  direction: Direction;
  category: string;
  merchant: string;
  note: string;
  receipt: string;
  source: TransactionSource | "";
  aiCategorized: boolean;
  created: string;
  updated: string;
}

export interface Budget {
  id: string;
  category: string;
  monthlyLimit: number;
  period: string;
  created: string;
  updated: string;
}

export interface BudgetStatus extends Budget {
  /** This month's expense total in the budget's category. */
  spent: number;
  /** spent / monthlyLimit, capped at a sensible display ceiling by the UI. */
  ratio: number;
  over: boolean;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  priority: number;
  created: string;
  updated: string;
}

export type NotificationType = "budget_overspend" | "goal_milestone" | "info";

export interface AppNotification {
  id: string;
  type: NotificationType | "";
  title: string;
  message: string;
  read: boolean;
  created: string;
}
