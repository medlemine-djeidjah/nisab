"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { createBrowserClient } from "@/lib/pb/client";

const PROVIDER = "google";

export function OAuthButton({ redirectTo = "/dashboard" }: { redirectTo?: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);
    try {
      const pb = createBrowserClient();
      const authData = await pb
        .collection("users")
        .authWithOAuth2({ provider: PROVIDER });

      // Hand the freshly-issued token to the server to set the httpOnly cookie.
      const res = await fetch("/api/auth/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: authData.token,
          record: authData.record,
        }),
      });
      if (!res.ok) throw new Error("Could not establish session.");

      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "OAuth sign-in failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={handleClick}
        disabled={loading}
      >
        {loading ? "Connecting…" : "Continue with Google"}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
