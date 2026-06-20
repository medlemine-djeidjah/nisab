"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  categoriesFor,
  label,
  type AccountType,
} from "@/lib/finance/categories";
import {
  createTransactionAction,
  type TransactionState,
} from "@/lib/transactions/actions";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

interface AccountOption {
  id: string;
  name: string;
  type: AccountType | "";
}

export function TransactionForm({ accounts }: { accounts: AccountOption[] }) {
  const [direction, setDirection] = useState<"income" | "expense">("expense");
  const [state, formAction, pending] = useActionState<TransactionState, FormData>(
    createTransactionAction,
    null,
  );

  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="direction">Type</Label>
        <select
          id="direction"
          name="direction"
          className={selectClass}
          value={direction}
          onChange={(e) => setDirection(e.target.value as "income" | "expense")}
        >
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="amount">Amount</Label>
        <Input id="amount" name="amount" type="number" step="any" min="0" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="account">Account</Label>
        <select id="account" name="account" className={selectClass} defaultValue="">
          <option value="">— none —</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="date">Date</Label>
        <Input id="date" name="date" type="date" defaultValue={today} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="category">Category</Label>
        <select id="category" name="category" className={selectClass} defaultValue="">
          <option value="">
            {direction === "expense" ? "Uncategorized (let AI decide)" : "—"}
          </option>
          {categoriesFor(direction).map((c) => (
            <option key={c} value={c}>
              {label(c)}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="merchant">Merchant</Label>
        <Input id="merchant" name="merchant" placeholder="e.g. Grocery store" />
      </div>

      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="note">Note</Label>
        <Input id="note" name="note" placeholder="Optional details" />
      </div>

      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="receipt">Receipt (optional)</Label>
        <Input
          id="receipt"
          name="receipt"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
        />
      </div>

      {state?.error && (
        <p className="text-sm text-destructive sm:col-span-2">{state.error}</p>
      )}

      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Add transaction"}
        </Button>
      </div>
    </form>
  );
}
