# Budgety web application

The web app is a Next.js modular monolith. Product/domain behavior belongs in `src/modules`; keep route and UI code as adapters around those modules. See [`src/modules/README.md`](src/modules/README.md) and the [REST v1 contract](../docs/api/v1.md) before adding routes.

## Local setup

Requirements: Node.js 24 and Docker Compose.

```bash
npm ci
cp .env.example .env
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

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Database versions

Run `git fetch origin main` followed by `npm run db:compare` from web/ to inspect local migrations alongside the most recent preview and production results. Use `npm run db:compare -- --refresh` for a new hosted report. See [deployment and recovery](../docs/releases.md) for exit codes and setup.
