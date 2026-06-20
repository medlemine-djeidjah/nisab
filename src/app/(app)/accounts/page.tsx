import { AccountForm } from "@/components/accounts/account-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { deleteAccountAction } from "@/lib/accounts/actions";
import { listAccountsWithBalances } from "@/lib/data/accounts";
import { label } from "@/lib/finance/categories";
import { formatMoney } from "@/lib/finance/format";
import { createServerClient } from "@/lib/pb/server";

export default async function AccountsPage() {
  const pb = await createServerClient();
  const userId = pb.authStore.record!.id;
  const profile = await pb
    .collection("profiles")
    .getFirstListItem(`user = "${userId}"`)
    .catch(() => null);
  const defaultCurrency = (profile?.currency as string) || "USD";

  const accounts = await listAccountsWithBalances();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Accounts</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add an account</CardTitle>
          <CardDescription>
            Cash, bank, mobile money or an investment account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AccountForm defaultCurrency={defaultCurrency} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your accounts</CardTitle>
          <CardDescription>
            Current balance = opening balance + recorded income − expenses.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {accounts.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No accounts yet.
            </p>
          ) : (
            <ul className="divide-y">
              {accounts.map((a) => (
                <li key={a.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium">{a.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.type ? label(a.type) : "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-semibold tabular-nums">
                      {formatMoney(a.currentBalance, a.currency || defaultCurrency)}
                    </span>
                    <form action={deleteAccountAction}>
                      <input type="hidden" name="id" value={a.id} />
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
    </div>
  );
}
