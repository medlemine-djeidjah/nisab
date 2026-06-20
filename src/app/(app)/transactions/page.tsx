import { CategorizeButton } from "@/components/transactions/categorize-button";
import { CsvImport } from "@/components/transactions/csv-import";
import { TransactionForm } from "@/components/transactions/transaction-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { listAccounts } from "@/lib/data/accounts";
import { listTransactions } from "@/lib/data/transactions";
import { label } from "@/lib/finance/categories";
import { formatMoney } from "@/lib/finance/format";
import { createServerClient } from "@/lib/pb/server";
import { deleteTransactionAction } from "@/lib/transactions/actions";

export default async function TransactionsPage() {
  const pb = await createServerClient();
  const userId = pb.authStore.record!.id;
  const profile = await pb
    .collection("profiles")
    .getFirstListItem(`user = "${userId}"`)
    .catch(() => null);
  const currency = (profile?.currency as string) || "USD";

  const [accounts, txns] = await Promise.all([
    listAccounts(),
    listTransactions(),
  ]);
  const accountName = new Map(accounts.map((a) => [a.id, a.name]));
  const uncategorized = txns.filter(
    (t) => t.direction === "expense" && !t.category,
  ).length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Transactions</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a transaction</CardTitle>
          <CardDescription>
            Record income or an expense. Leave an expense uncategorized to let
            the AI classify it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TransactionForm accounts={accounts} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Import from CSV</CardTitle>
          <CardDescription>
            Bulk-add transactions from a bank or spreadsheet export.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CsvImport accounts={accounts} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-base">History</CardTitle>
            <CardDescription>
              {txns.length} transaction{txns.length === 1 ? "" : "s"}
            </CardDescription>
          </div>
          {uncategorized > 0 && <CategorizeButton count={uncategorized} />}
        </CardHeader>
        <CardContent>
          {txns.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No transactions yet.
            </p>
          ) : (
            <ul className="divide-y">
              {txns.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {t.merchant || t.note || "(no description)"}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                      <span>{(t.date || t.created).slice(0, 10)}</span>
                      {t.account && accountName.get(t.account) && (
                        <span>· {accountName.get(t.account)}</span>
                      )}
                      {t.category && (
                        <span>
                          · {label(t.category)}
                          {t.aiCategorized ? " (AI)" : ""}
                        </span>
                      )}
                      {t.direction === "expense" && !t.category && (
                        <span className="text-amber-600">· uncategorized</span>
                      )}
                      {t.receiptUrl && (
                        <a
                          href={t.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary underline-offset-4 hover:underline"
                        >
                          · receipt
                        </a>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        t.direction === "income"
                          ? "font-semibold tabular-nums text-emerald-600"
                          : "font-semibold tabular-nums text-red-600"
                      }
                    >
                      {t.direction === "income" ? "+" : "−"}
                      {formatMoney(t.amount, currency)}
                    </span>
                    <form action={deleteTransactionAction}>
                      <input type="hidden" name="id" value={t.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        Delete
                      </Button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        AI categorization is a best-effort convenience — review and correct as
        needed.
      </p>
    </div>
  );
}
