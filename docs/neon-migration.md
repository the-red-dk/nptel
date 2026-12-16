# Move NPTELBoard from Supabase to Neon

Neon Free scales compute to zero when idle and wakes on the next query. The first request may be slower. Check the current [Neon limits](https://neon.com/docs/introduction/plans) before migrating.

1. Create a free project at [Neon](https://console.neon.tech/). Use a new, empty database. Copy its **direct** connection string from Connect for the migration and its **pooled** connection string for Vercel. Keep both private.
2. In GitHub, open the repository's **Settings → Secrets and variables → Actions**. Keep the existing `DATABASE_URL` pointing to Supabase. Add `TARGET_DATABASE_URL` with the Neon direct URL.
3. Take a backup of the source. In Vercel set `DATABASE_MIGRATION_READ_ONLY=true` and redeploy. This pauses result submissions, course requests and admin edits. Temporarily disable the scheduled catalog sync workflow in GitHub. The copy uses a consistent snapshot; later writes will not be included.
4. In **Actions**, run **Copy database to new PostgreSQL** on `master`, entering `COPY` when prompted. It applies migrations to the target and copies application records with their IDs. It refuses to copy into a target containing application records and checks counts before committing.
5. After a successful run, set Vercel's production `DATABASE_URL` to the Neon pooled URL and redeploy. Use the provider's TLS settings. If needed for Prisma 6 with the pooler, append `pgbouncer=true` as a query parameter. Set preview separately if desired.
6. Change the GitHub Actions `DATABASE_URL` secret to the Neon direct URL so scheduled catalog syncs use the new database. Check course search and existing statistics. Remove `DATABASE_MIGRATION_READ_ONLY` in Vercel and redeploy, then re-enable the catalog workflow. Check a new submission.
7. Keep the Supabase project and backup until you have verified the new site. If the copy fails, do not switch connections. The copy transaction rolls back on failure.

The copy includes courses, submissions, course requests, OTP records and rate-limit buckets. Prisma migration history is created separately on the target. Never paste connection strings into chat or commit them to Git.
