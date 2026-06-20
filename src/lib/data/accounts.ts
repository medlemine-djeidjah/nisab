import "server-only";

import { createServerClient } from "@/lib/pb/server";
import type { Account, AccountWithBalance, Transaction } from "./types";

/** All of the current user's accounts, oldest first. */
export async function listAccounts(): Promise<Account[]> {
  const pb = await createServerClient();
  const records = await pb.collection("accounts").getFullList({
    sort: "created",
  });
  return records as unknown as Account[];
}

/**
 * Accounts with a computed current balance (opening balance + net of the
 * account's transactions). Computing keeps balances drift-free across any
 * transaction create/edit/delete — `accounts.balance` stays the opening figure.
 */
export async function listAccountsWithBalances(): Promise<AccountWithBalance[]> {
  const pb = await createServerClient();
  const [accounts, txns] = await Promise.all([
    pb.collection("accounts").getFullList({ sort: "created" }),
    pb.collection("transactions").getFullList({ fields: "account,amount,direction" }),
  ]);

  const net = new Map<string, number>();
  for (const t of txns as unknown as Transaction[]) {
    const delta = t.direction === "income" ? t.amount : -t.amount;
    net.set(t.account, (net.get(t.account) ?? 0) + delta);
  }

  return (accounts as unknown as Account[]).map((a) => ({
    ...a,
    currentBalance: a.balance + (net.get(a.id) ?? 0),
  }));
}
