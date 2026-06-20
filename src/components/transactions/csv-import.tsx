"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  importTransactionsCsvAction,
  type ImportState,
} from "@/lib/transactions/actions";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

interface AccountOption {
  id: string;
  name: string;
}

export function CsvImport({ accounts }: { accounts: AccountOption[] }) {
  const [state, formAction, pending] = useActionState<ImportState, FormData>(
    importTransactionsCsvAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Columns: <code>date, amount, type, category, description, note</code>.
        Direction is read from <code>type</code>, or inferred from the amount
        sign (negative = expense).
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="file">CSV file</Label>
          <Input id="file" name="file" type="file" accept=".csv,text/csv" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="import-account">Assign to account</Label>
          <select id="import-account" name="account" className={selectClass} defaultValue="">
            <option value="">— none —</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {state && "error" in state && state.error && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}
      {state && "imported" in state && (
        <p className="text-sm text-muted-foreground">
          Imported {state.imported} transaction{state.imported === 1 ? "" : "s"}
          {state.skipped > 0 ? `, skipped ${state.skipped}` : ""}.
        </p>
      )}

      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Importing…" : "Import CSV"}
      </Button>
    </form>
  );
}
