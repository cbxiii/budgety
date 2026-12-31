# Budgety web application

The web app is a Next.js modular monolith. Product/domain behavior belongs in `src/modules`; keep route and UI code as adapters around those modules. See [`src/modules/README.md`](src/modules/README.md) and the [REST v1 contract](../docs/api/v1.md) before adding routes.

## Local setup

Requirements: Node.js 24 and Docker Compose.

```bash
npm ci
cp -n .env.example .env
npm run db:setup
npm run db:smoke
npm run dev
```

The local PostgreSQL credentials in `.env.example` are for loopback development only. Never reuse them outside local development. `db:setup` starts PostgreSQL, generates Prisma Client, applies committed migrations, and inserts an idempotent fictional workspace. The seed command refuses to run when `NODE_ENV=production`.

Useful database commands:

```bash
npm run db:up
npm run db:migrate -- --name describe_change
npm run db:deploy
npm run db:seed
npm run db:down
```

Use `db:migrate` to create a migration during local development and commit the generated migration. Deployment environments apply committed migrations with `db:deploy`. Do not use `prisma db push` as a substitute for reviewed migrations.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Private deployment

Follow the [preview checklist](../docs/setup-resume.md). Run `npm run setup:check` to inspect the linked project and GitHub protections.

### Private workspaces

Open the app at the exact APP_BASE_URL from .env. Signed-out requests to / go to /sign-in.

For local development use Node 24.12+ and the values in .env.example. Set EMAIL in .env to your personal email and SEED_USER_PASSWORD to a unique local password of 8+ characters. Use a local PostgreSQL database dedicated to the emulator. Run npm run db:setup on first use or npm run db:deploy for an existing database.

1. From web run npm run auth:local and keep the terminal open. Stop with Ctrl+C to save emulator identities under ignored .firebase/auth-state. Keep that state with this database, since accounts are bound to UIDs.
2. In another terminal run npm run db:seed:auth and npm run dev. Sign in with student@example.test and SEED_USER_PASSWORD. Repeat seeding preserves existing accounts and edits. Try registering the student again to test recovery.
3. Sign out and choose Create account with your EMAIL. Follow the local verification link printed by the emulator and return to the original tab. Add your own opening balance or skip. Local verification sends no mail. Emulator accounts are independent of hosted Firebase. Use synthetic amounts in development.

See [Firebase deployment](../docs/adr/0006-authentication.md) for hosted setup. Run LEDGER_TEST_DATABASE=disposable npm run test:access against a migrated throwaway database.
