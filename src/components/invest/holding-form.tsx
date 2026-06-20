"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ASSET_TYPES, label } from "@/lib/finance/categories";
import { createHoldingAction, type HoldingState } from "@/lib/holdings/actions";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export function HoldingForm() {
  const [state, formAction, pending] = useActionState<HoldingState, FormData>(
    createHoldingAction,
    null,
  );

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" placeholder="e.g. Gold savings" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="assetType">Asset type</Label>
        <select id="assetType" name="assetType" className={selectClass} defaultValue="gold">
          {ASSET_TYPES.map((t) => (
            <option key={t} value={t}>
              {label(t)}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="amountInvested">Amount invested</Label>
        <Input id="amountInvested" name="amountInvested" type="number" step="any" min="0" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="currentValue">Current value</Label>
        <Input id="currentValue" name="currentValue" type="number" step="any" min="0" />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="notes">Notes</Label>
        <Input id="notes" name="notes" placeholder="Optional" />
      </div>
      {state?.error && (
        <p className="text-sm text-destructive sm:col-span-2">{state.error}</p>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add holding"}
        </Button>
      </div>
    </form>
  );
}
