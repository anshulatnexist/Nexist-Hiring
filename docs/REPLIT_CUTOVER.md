# Cutover: Railway (SQLite) → Replit (Postgres)

About 45 minutes. Tell the team not to use Nexist Hire during the window.

> ⚠️ Railway auto-deploys `main`. Merging the `replit-postgres` branch puts Postgres code on
> Railway, which has no `DATABASE_URL`, so the live app breaks. **Merge only at step 2, after the
> export.**

## 1. Export the live data from Railway
On your Mac, with the Railway CLI linked to the project (`railway link`):

```bash
# consistent snapshot, including anything still in the WAL file
railway ssh -s <service> -- node -e "require('better-sqlite3')('/data/app.db').backup('/data/export.db').then(()=>console.log('backup ok'))"
railway ssh -s <service> -- sha256sum /data/export.db
railway ssh -s <service> -- base64 /data/export.db > app.db.b64
base64 -D -i app.db.b64 -o app.db && shasum -a 256 app.db   # must match the line above
```

## 2. Merge `replit-postgres` into `main`
Railway's next deploy is expected to break from here on.

## 3. Import into Replit
Go to replit.com/import, choose GitHub, then `anshulatnexist/nexist-hiring`, and import it into the
Nexist workspace.

## 4. Add Replit Secrets
- `AUTH_SECRET`: a new one is fine, but everyone will need to log in again.
- `APP_URL`: set this after the first publish.
- Optional integration keys from `.env.example`.

## 5. Rehearse in development
In the Replit Shell, after uploading `app.db` to the workspace:

```bash
npm install && npm run db:migrate
npm run db:copy-from-sqlite -- app.db --dry-run
```

## 6. Publish
Approve the database changes in the Publish pane. This creates the empty production tables. It
must show **no** data-loss warnings.

## 7. Load production
Get the production `DATABASE_URL` from Publishing → Adjust settings → Production app secrets.
Treat it as a password and don't paste it anywhere else.

```bash
DATABASE_URL='<production url>' npm run db:copy-from-sqlite -- app.db --dry-run
DATABASE_URL='<production url>' npm run db:copy-from-sqlite -- app.db
```

## 8. Go live
Set `APP_URL` to the published URL and republish. Log in and spot-check the jobs, candidates and
pipelines.

## 9. Clean up
- Delete `app.db` / `app.db.b64` from Replit and your Mac, because they contain candidate
  personal data.
- Remove `railway.json` and `nixpacks.toml`.
- Keep Railway stopped (not deleted) for a week as a fallback, then delete it.

## Open decision
Production's existing jobs probably never got the default automation flow added (see commit
757ad67). Adding it would switch live automation on for those jobs. Once real email is connected,
that sends real invites, so it's deliberately not done automatically.
