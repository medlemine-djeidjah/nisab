"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  updateProfileAction,
  type SettingsState,
} from "@/lib/profile/actions";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export interface ProfileValues {
  currency: string;
  country: string;
  halalMode: boolean;
  riskTolerance: string;
  monthlyIncomeEstimate: number;
  dependents: number;
  financialGoalsSummary: string;
}

export function SettingsForm({ profile }: { profile: ProfileValues }) {
  const [state, formAction, pending] = useActionState<SettingsState, FormData>(
    updateProfileAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-5">
      <label className="flex items-start gap-3 rounded-lg border p-4">
        <input
          type="checkbox"
          name="halalMode"
          defaultChecked={profile.halalMode}
          className="mt-0.5 size-4 rounded border-input"
        />
        <span className="text-sm">
          <span className="font-medium">Halal mode</span> — screen all AI
          guidance for sharia-compliant, riba-free strategies. Recommended; on
          by default. This flows through the plan generator and the advisor.
        </span>
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Input
            id="currency"
            name="currency"
            maxLength={3}
            defaultValue={profile.currency}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="country">Country</Label>
          <Input id="country" name="country" defaultValue={profile.country} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="riskTolerance">Risk tolerance</Label>
          <select
            id="riskTolerance"
            name="riskTolerance"
            className={selectClass}
            defaultValue={profile.riskTolerance || "moderate"}
          >
            <option value="conservative">Conservative</option>
            <option value="moderate">Moderate</option>
            <option value="aggressive">Aggressive</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="monthlyIncomeEstimate">Monthly income (est.)</Label>
          <Input
            id="monthlyIncomeEstimate"
            name="monthlyIncomeEstimate"
            type="number"
            min={0}
            step="any"
            defaultValue={profile.monthlyIncomeEstimate}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dependents">Dependents</Label>
          <Input
            id="dependents"
            name="dependents"
            type="number"
            min={0}
            defaultValue={profile.dependents}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="financialGoalsSummary">Goals summary</Label>
          <Input
            id="financialGoalsSummary"
            name="financialGoalsSummary"
            defaultValue={profile.financialGoalsSummary}
          />
        </div>
      </div>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state?.ok && <p className="text-sm text-emerald-600">Saved.</p>}

      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}
