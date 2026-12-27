# 001 — Verify and maintain the ledger foundation

Baseline 3d83df2. Node 24, PostgreSQL and Prisma. The workspace foundation gives each identity one workspace. Preserve existing identities and use fictional fixtures for verification.

1. Review web/prisma/schema.prisma and the additive ledger migration against ADR-0004. From web/ set DATABASE_URL to a disposable PostgreSQL database, install with npm ci, then run npm run db:generate and npm run db:deploy twice. Expect zero pending migrations on the second pass. Stop on drift or a reset prompt.
2. Run npm run db:seed twice and npm run db:smoke. Expect a single seeded workspace on a clean database. Repeat with the workspace foundation pre-seeded before upgrading. Check preservation of the original owner.
3. Use src/modules/ledger/application.ts through ledger(verifiedOwnerId). Keep arithmetic in domain.ts and use the shared Prisma client. Run LEDGER_TEST_DATABASE=disposable npm run test:ledger only on a disposable migrated database. The test installs a temporary constraint to force transfer failure. Require rollback, isolation, correct cents and calendar boundaries, linked refunds, revision conflicts, pagination, reconciliation and archive checks to pass.
4. Keep docs/api/v1.md and docs/api/openapi-v1.yaml synchronized. Run npm run api:check, npm run format:check, npm run lint, npx tsc --noEmit and npm run build. Require exit code zero throughout.

Keep authentication, handlers, UI and imports outside this change. Before connecting handlers implement session verification and atomic replay as specified in the API contract. Preserve signed changes, category propagation and workspace isolation in every future posting path.
