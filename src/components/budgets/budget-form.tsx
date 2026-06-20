"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createBudgetAction, type BudgetState } from "@/lib/budgets/actions";
import { EXPENSE_CATEGORIES, label } from "@/lib/finance/categories";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export function BudgetForm() {
  const [state, formAction, pending] = useActionState<BudgetState, FormData>(
    createBudgetAction,
    null,
  );

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="category">Category</Label>
        <select id="category" name="category" className={selectClass} defaultValue="food">
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {label(c)}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="monthlyLimit">Monthly limit</Label>
        <Input
          id="monthlyLimit"
          name="monthlyLimit"
          type="number"
          step="any"
          min="0"
          required
        />
      </div>
      {state?.error && (
        <p className="text-sm text-destructive sm:col-span-2">{state.error}</p>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Set budget"}
        </Button>
      </div>
    </form>
  );
}
