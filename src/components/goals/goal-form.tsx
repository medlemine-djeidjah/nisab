"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createGoalAction, type GoalState } from "@/lib/goals/actions";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export function GoalForm() {
  const [state, formAction, pending] = useActionState<GoalState, FormData>(
    createGoalAction,
    null,
  );

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="name">Goal</Label>
        <Input id="name" name="name" placeholder="Emergency fund" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="targetAmount">Target amount</Label>
        <Input
          id="targetAmount"
          name="targetAmount"
          type="number"
          step="any"
          min="0"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="currentAmount">Saved so far</Label>
        <Input
          id="currentAmount"
          name="currentAmount"
          type="number"
          step="any"
          min="0"
          defaultValue={0}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="targetDate">Target date</Label>
        <Input id="targetDate" name="targetDate" type="date" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="priority">Priority</Label>
        <select id="priority" name="priority" className={selectClass} defaultValue="3">
          <option value="1">1 — Emergency fund</option>
          <option value="2">2 — High-interest debt</option>
          <option value="3">3 — Growth investing</option>
          <option value="4">4 — Other</option>
        </select>
      </div>
      {state?.error && (
        <p className="text-sm text-destructive sm:col-span-2">{state.error}</p>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add goal"}
        </Button>
      </div>
    </form>
  );
}
