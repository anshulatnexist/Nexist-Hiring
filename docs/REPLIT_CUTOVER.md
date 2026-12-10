# Go-live on Replit (fresh start)

Decision (10 Dec 2026): start fresh. The Railway trial had expired and the app was already offline,
so no data is carried over from Railway.

## 1. Merge `replit-postgres` into `main`
Railway is offline, so merging has no effect there.

## 2. Import into Replit
Go to replit.com/import, choose GitHub, then `anshulatnexist/nexist-hiring`, and import it into
the Nexist workspace.

## 3. Secrets (Replit → Tools → Secrets)
- `AUTH_SECRET`: a random string, generated with
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- `APP_URL`: the published URL. Set it after the first publish, then republish.
- Optional integration keys from `.env.example`, such as `ANTHROPIC_API_KEY` and `RESEND_API_KEY`.

`DATABASE_URL` is set by Replit automatically. Don't add it.

## 4. Development database (Replit Shell)
```bash
npm install
npm run db:migrate   # creates the tables
npm run db:seed      # optional: demo data for trying things out in development only
```

## 5. Publish
Approve the database changes in the Publish pane. This creates the production tables, and it must
show **no** data-loss warnings.

## 6. Create the production admin
Get the production `DATABASE_URL` from Publishing → Adjust settings → Production app secrets. Treat
it as a password.

```bash
DATABASE_URL='<production url>' ADMIN_EMAIL=you@nexist.com.au ADMIN_NAME="Your Name" npm run db:bootstrap
```

This creates the Nexist company, one admin login and the global test library. The password is
random and **printed once**, so save it to your password manager immediately. Bootstrap refuses to
run if the database already has a company. Never run `db:seed` against production.

## 7. Go live
Set `APP_URL` to the published URL and republish. Log in, then add your colleagues under
Settings → Users.

## 8. Clean up
- Remove `railway.json` and `nixpacks.toml`.
- Delete the Railway project (`vibrant-motivation`) once you're happy.
