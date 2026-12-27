# Deferred production runbook

The [private preview](setup-resume.md) supersedes this historical procedure. The Actions release and preview workflows have been retired. Database reports and recovery are manual only and require separate provisioning.

## Read the migration state

From web/ with Node 24, npm ci, GitHub CLI authentication and a loopback DATABASE_URL, run:

```sh
git fetch origin main
npm run db:compare
npm run db:compare -- --refresh
npm run --silent db:compare -- --json
```

Local comparison uses a temporary database on the local PostgreSQL server. It requires CREATEDB permission or a separate loopback SCRATCH_URL for scratch space. It reads migration history and runs Prisma diff against a replay of the successful migrations. The target stays read-only. For local-only diagnostics run npm run db:compare -- --target=local. Exit 0 means compatible, 1 indicates drift and 2 indicates an incomplete comparison. A positive relativeToMain means extra local migrations. An intact prefix with pending migrations is safe to inspect. Compare the latest migration, pending names and schema independently. Triggers, views and custom check constraints require separate review.

Database runs daily at 06:17 UTC, on demand and after a successful release. Cached results older than one day or at a different origin/main commit are stale. For failed checks inspect GitHub Actions → Database and run the refresh command. Hosted credentials stay in GitHub. Artifacts contain migration identifiers, hashes and statuses only.

## Owner setup checklist

1. Confirm the repository is public, the owner is the sole writer, fork jobs have read-only permissions and main requires the GitHub Actions release gate. Ensure GitHub notifications for failed workflows reach the maintainer. Verify the protected environments permit only the main branch. Only sensitive-release needs an owner reviewer. Keep all deployment secrets in environments.
2. Create two distinct Neon Free projects in the same supported US region as the application. Use PostgreSQL 17, database budgety, public application schema and separate login roles per project. Use budgety_migrator as schema owner, budgety_runtime with no inheritance of admin privileges and budgety_reader with read-only history and schema visibility. Apply the roles script after migration. Use direct URLs for reads and migrations and pooled URLs for runtime with sslmode=verify-full. Verify restricted roles, encryption and restore history in provider settings. Disable paid upgrades. Never put a production connection string in a local file.
3. Create a Vercel Hobby project with web as root. Enable private Vercel Authentication on previews and system environment variables. Enable automatic Git builds with main as the production branch. Disable Auto-assign Custom Production Domains in Production branch tracking before linking Git. GitHub Actions promotes its own verified deployment. Use the Actions URL for database-backed previews and account for both builds in the free quota. Use npm ci as install and npm run db:generate followed by npm run build as build. Leave production signup disabled. Verify deployment protection before enabling the preview resolver. Keep provider secrets out of build settings. Use a separate preview project if credentials cannot be isolated. Stop if free quotas, protected previews, scoped provider access or the spending ceiling cannot be guaranteed.
4. Set repository variables PREVIEW_HOST and PRODUCTION_HOST to the distinct direct endpoint hostnames. Set PREVIEW_PROJECT, PRODUCTION_PROJECT, PREVIEW_BRANCH, VERCEL_ORG_ID, VERCEL_PROJECT_ID and PRODUCTION_URL. Use the shared preview parent branch ID. Use HTTPS without a trailing slash for the public URL.
5. Populate GitHub Settings → Environments using the table. Keep owner credentials outside agent sessions. Limit Neon automation to the preview project.

| Environment | Secrets |
| --- | --- |
| hosted-preview | MIGRATION_URL, RUNTIME_URL, VERCEL_TOKEN, SMOKE_SECRET for automation bypass, NEON_API_KEY |
| production | MIGRATION_URL, READ_URL, RUNTIME_URL, VERCEL_TOKEN |
| database-report | PREVIEW_READ_URL, PRODUCTION_READ_URL |
| sensitive-release | No credentials. Owner review only. |

## Release and recovery

Run CI against an exact base. Trusted PRs use the private URL in Actions. For an outside PR, review its code including packages, workflow and build hooks, then dispatch Private preview from main with the PR number and full reviewed SHA. For schema changes verify the private URL and record the run before merging. Closed temporary branches are removed by the daily cleanup. Real records are prohibited. Shared fictional edits reset weekly.

A passing main push starts Release. Inspect the commit, pending changes and preview results. Sensitive changes require a successful Fictional recovery run at the same commit. Set the production environment variable RECOVERY_RUN to that numeric Actions run ID before approving. For first installation initialize and seed fictional preview before the drill. Verify production separately by rebuilding from empty. Keep incompatible changes in separate expand, switch and removal PRs.

If drift appears, stop releases. Check origin/main, the deploy run and the provider migration history. Resolve failed migrations with the maintainer and a reviewed repair. Never edit an applied migration or reset production. Re-run the original successful main CI push for a retry while its commit remains current. If migration succeeds but promotion fails, check the live SHA and select the last compatible deployment in Vercel. Health failure after promotion triggers an application rollback when a previous target exists. Only the owner may authorize production data recovery.

Record the owner, UTC time, deployment ID, SHA, compare summary and restore timing in the verification checklist. Perform a manual restore drill after data transformations. Before accepting real users require owner approval, verified MFA and revocation, ownership isolation, email delivery, deletion policy, approved recovery targets and an isolated production backup restore.
