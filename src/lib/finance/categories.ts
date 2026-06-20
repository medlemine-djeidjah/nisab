/** Fixed category enums shared by the UI, the data layer, and the AI categorizer. */

export const EXPENSE_CATEGORIES = [
  "housing",
  "food",
  "transport",
  "utilities",
  "healthcare",
  "education",
  "debt",
  "entertainment",
  "shopping",
  "savings",
  "charity",
  "other",
] as const;

export const INCOME_CATEGORIES = [
  "salary",
  "business",
  "investment_income",
  "gift",
  "other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];

export const ACCOUNT_TYPES = [
  "cash",
  "bank",
  "mobile_money",
  "investment",
] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

/** Hybrid investment vehicle set — local real assets + international funds. */
export const ASSET_TYPES = [
  "real_estate",
  "gold",
  "etf",
  "reit",
  "sme",
  "fixed_deposit",
  "livestock",
  "savings_circle",
  "bond",
] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

export function categoriesFor(direction: "income" | "expense"): readonly string[] {
  return direction === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

const LABELS: Record<string, string> = {
  mobile_money: "Mobile money",
  investment_income: "Investment income",
  real_estate: "Real estate",
  fixed_deposit: "Fixed deposit",
  savings_circle: "Savings circle",
  etf: "ETF",
  reit: "REIT",
  sme: "SME / business",
};

/** Human-friendly label for an enum value (e.g. "mobile_money" -> "Mobile money"). */
export function label(value: string): string {
  if (LABELS[value]) return LABELS[value];
  return value.charAt(0).toUpperCase() + value.slice(1);
}
