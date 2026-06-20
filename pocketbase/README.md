# PocketBase (Nisab backend)

The backend is a single PocketBase binary + SQLite. Schema is version-controlled
in `pb_migrations/`; scheduled/event logic lives in `pb_hooks/`.

## 1. Get the binary

Download the PocketBase binary for your OS from <https://pocketbase.io/docs/>
(or GitHub releases) and place it in this directory as `./pocketbase`.
The binary, and `pb_data/`, are git-ignored.

## 2. Create the first superuser

```bash
cd pocketbase
./pocketbase superuser create admin@nisab.local "changeme-please"
```

Use the same email/password in the app's `.env.local`
(`POCKETBASE_ADMIN_EMAIL` / `POCKETBASE_ADMIN_PASSWORD`).

## 3. Run (applies migrations automatically)

```bash
./pocketbase serve
```

This creates all domain collections (`profiles`, `accounts`, `transactions`,
`budgets`, `goals`, `investment_plans`, `holdings`, `chat_messages`) from
`pb_migrations/1718900000_init_collections.js`, each with per-user API rules.

Admin UI: <http://127.0.0.1:8090/_/>

## 4. Enable an OAuth2 provider (optional, for the "Continue with Google" button)

In the Admin UI → Collections → `users` → Options → OAuth2, enable **Google**
and fill in the client ID/secret. The app's `OAuthButton` uses provider
`google`; change `PROVIDER` in `src/components/auth/oauth-button.tsx` to use a
different one.

## Notes

- The Next.js app talks to PocketBase at `POCKETBASE_URL` (server) and
  `NEXT_PUBLIC_POCKETBASE_URL` (browser) — default `http://127.0.0.1:8090`.
- Signup creates the `users` record via the superuser client, so the `users`
  collection create rule can stay locked down.
