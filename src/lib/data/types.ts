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
