import "server-only";

import { createServerClient } from "@/lib/pb/server";
import type { Transaction } from "./types";

export interface TransactionView extends Transaction {
  /** Resolved receipt URL, or "" when there is no attachment. */
  receiptUrl: string;
}

/** All of the current user's transactions (newest first) with receipt URLs. */
export async function listTransactions(): Promise<TransactionView[]> {
  const pb = await createServerClient();
  const records = await pb.collection("transactions").getFullList({
    sort: "-date,-created",
  });

  return records.map((record) => {
    const tx = record as unknown as Transaction;
    return {
      ...tx,
      receiptUrl: tx.receipt ? pb.files.getURL(record, tx.receipt) : "",
    };
  });
}
