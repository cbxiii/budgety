# Repository Guidelines

## Project Structure & Module Organization

Budgety’s Next.js application lives in `web/`. Read `web/AGENTS.md` before editing the app and consult the installed Next.js guides it references.

- Use `web/src/app/` for routes and layouts, `web/src/components/ui/` for reusable controls, and `web/public/` for static assets.
- Put financial rules and calculations in `web/src/modules/<domain>/`. Keep them independent of React and HTTP. See `web/src/modules/README.md` for module boundaries.
- Use `web/src/lib/db.ts` for Prisma access. The schema, migrations, and seed live in `web/prisma/`.
- Check `docs/api/v1.md` before changing routes and `docs/adr/` for architecture decisions.

## Build, Test, and Development Commands

Use Node.js 24 and Docker Compose. Run these commands from `web/`:

- `npm ci` installs dependencies from the lockfile.
- `cp .env.example .env` creates a local configuration on first setup. Keep credentials local.
- `npm run db:setup` starts PostgreSQL, generates Prisma Client, applies migrations, and seeds a fictional workspace.
- `npm run dev` starts the development server.
- `npm run build` creates a production build. Run `npm start` to serve it.

For schema changes, run `npm run db:migrate -- --name add_account_index` with a descriptive name. Review and commit the generated migration.

## Coding Style & Naming Conventions

Prioritize human-readable code over clever shortcuts. Use descriptive names, put units in constants such as `SESSION_MAX_AGE_SECONDS`, and write guard clauses with braces. Keep validation, state changes, and error handling easy to follow. Prefer typed errors or stable error codes over matching error message text.

Use TypeScript, two-space indentation, PascalCase for React components, and camelCase for functions and variables. Follow existing lowercase filenames such as `button.tsx`. Run `npm run format:check` for Prettier and `npm run lint` for ESLint.

## Testing Guidelines

Run `npx tsc --noEmit` and `npm run build` before review. Run `npm run db:smoke` after database setup to verify seeded data with `scripts/db-smoke.ts`. The project currently has no unit-test runner or coverage threshold. For UI changes, describe the steps you tested and the observed results.

## Commit & Pull Request Guidelines

Follow the history’s short, imperative commit subjects, such as “Gate V1 releases with CI checks.” Summarize the change, link relevant issues, and include verification results. Attach screenshots for visible changes. Confirm that **CI / release gate** passes before merging.
