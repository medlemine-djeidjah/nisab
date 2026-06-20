"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import {
  categorizeAction,
  type CategorizeState,
} from "@/lib/transactions/actions";

export function CategorizeButton({ count }: { count: number }) {
  const [state, formAction, pending] = useActionState<CategorizeState, FormData>(
    categorizeAction,
    null,
  );

  return (
    <form action={formAction} className="flex items-center gap-3">
      <Button type="submit" variant="secondary" size="sm" disabled={pending}>
        {pending
          ? "Categorizing…"
          : `Categorize ${count} with AI`}
      </Button>
      {state?.error && <span className="text-sm text-destructive">{state.error}</span>}
      {state?.ok !== undefined && !state.error && (
        <span className="text-sm text-muted-foreground">
          Categorized {state.ok} transaction{state.ok === 1 ? "" : "s"}.
        </span>
      )}
    </form>
  );
}
