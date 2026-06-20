"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveProfileAction, type ProfileState } from "@/lib/profile/actions";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState<ProfileState, FormData>(
    saveProfileAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Input id="currency" name="currency" placeholder="USD" maxLength={3} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="country">Country</Label>
          <Input id="country" name="country" placeholder="Mauritania" required />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="riskTolerance">Risk tolerance</Label>
        <select id="riskTolerance" name="riskTolerance" className={selectClass} defaultValue="moderate">
          <option value="conservative">Conservative</option>
          <option value="moderate">Moderate</option>
          <option value="aggressive">Aggressive</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="monthlyIncomeEstimate">Monthly income (est.)</Label>
          <Input
            id="monthlyIncomeEstimate"
            name="monthlyIncomeEstimate"
            type="number"
            min={0}
            step="any"
            placeholder="0"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dependents">Dependents</Label>
          <Input id="dependents" name="dependents" type="number" min={0} placeholder="0" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="financialGoalsSummary">Your goals (short summary)</Label>
        <Input
          id="financialGoalsSummary"
          name="financialGoalsSummary"
          placeholder="Emergency fund, then a house"
        />
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="halalMode"
          defaultChecked
          className="size-4 rounded border-input"
        />
        Halal mode (sharia-compliant screening) — recommended
      </label>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Saving…" : "Finish setup"}
      </Button>
    </form>
  );
}
