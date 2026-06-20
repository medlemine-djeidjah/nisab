"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { generatePlanAction, type PlanState } from "@/lib/plans/actions";

export function PlanGenerator({ hasPlan }: { hasPlan: boolean }) {
  const [state, formAction, pending] = useActionState<PlanState, FormData>(
    generatePlanAction,
    null,
  );

  return (
    <form action={formAction} className="flex items-center gap-3">
      <Button type="submit" disabled={pending}>
        {pending
          ? "Generating… (this can take a moment)"
          : hasPlan
            ? "Regenerate plan"
            : "Generate my plan"}
      </Button>
      {state?.error && <span className="text-sm text-destructive">{state.error}</span>}
    </form>
  );
}
