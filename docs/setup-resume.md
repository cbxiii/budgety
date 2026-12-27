# Budgety private preview at the end of V1

Develop locally with Docker PostgreSQL throughout V1. Merge up-to-date pull requests after **CI / release gate** passes. Defer Vercel setup and hosted checks until V1 is feature-complete. Both Neon projects are provisioned. If the linked Vercel project has automatic Git deployments enabled, disable them during development.

Only the maintainer may use this fictional workspace. Keep the Vercel project owner-only, disable sharing links and bypasses, and stay on free plans. Never enter financial records or bank credentials.

## Enable the private preview for the V1 release candidate

1. Open [Budgety settings](https://vercel.com/cbxiii/budgety/settings/environments). In Production → Branch Tracking change main to the reserved branch production. Keep that branch unused. Check that Git deployments are enabled, Vercel Authentication covers every preview, system variables are exposed, and no additional members have access. Pause if protection requires an upgrade.
2. Use Next.js, root web, Node 24, install command `npm ci` and build command `DATABASE_URL=postgresql://localhost/budgety npm run db:generate && npm run build`. The placeholder applies only to generation.
3. In Environment Variables select **Preview → main** individually for each row. Use Neon Connect on the preview project's budgety database, pooled budgety_runtime role, with sslmode=verify-full. Keep the direct migrator URL local.

| Name | Value |
| --- | --- |
| DATABASE_URL | Sensitive pooled runtime URL |
| PREVIEW_DB_HOST | Exact pooled hostname from that URL without port |
| BUDGETY_PRIVATE_PREVIEW | verified, only after checking owner access |

4. From the repository root run `npm --prefix web run setup:check` with gh and Vercel signed in. This checks metadata only. Confirm values and access manually. Keep the local .env and .vercel directory out of Git.
5. Merge through an up-to-date PR with CI / release gate passing. Confirm one successful Vercel preview for the merge SHA. Bookmark the main branch alias. In a signed-out window confirm Vercel blocks both / and /api/health. As owner check the sample dashboard and the health SHA. Confirm feature branches lack database access. On a failed build check the alias still serves the prior SHA. Revert a faulty merge through a checked PR and verify the restored dashboard.

## Database changes

The initial preview is seeded. For a fresh preview or schema upgrade, verify the direct Neon endpoint belongs to the fictional preview project and differs from production. From web in a temporary shell set DATABASE_URL to the direct budgety_migrator URL with sslmode=verify-full and PREVIEW_DB_HOST to its direct hostname. Run `npm run db:deploy`, then `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f ../.github/scripts/roles.sql`. For initial provisioning only run `SEED_TARGET=fictional-preview npm run db:seed`. Close that shell. Verify the runtime can read the sample workspace and cannot create schema objects. Apply backward-compatible migrations before merging, keeping the previous build usable. Defer destructive changes until a separate migration and recovery plan exists.
