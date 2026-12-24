# ADR-0001: Application architecture

- Date: 2026-12-24
- Status: Accepted
- Scope: V1 technology and deployment model

## Context

A single developer is building a responsive budgeting application with reliable financial workflows and security learning goals. Components should be maintainable, affordable in early development and extendable to future mobile clients.

## Alternatives

- Modular monolith: separate domain modules in one deployable application.
- Separate frontend/backend deployments: explicit service boundary, additional infrastructure and coordination.
- Microservices: independent service scaling and deployment, disproportionate operational overhead for V1.

## Decision

Use a modular monolith with Next.js/React/TypeScript, Tailwind CSS and shadcn/ui, a documented REST API, PostgreSQL and Prisma, Zod, Vitest, Playwright and GitHub Actions. Isolate business/domain logic from UI and request handlers. Target managed hosting/database and $0–25 monthly early cost, without assuming that pricing or specific providers are fixed.

Local, preview/staging and production environments are isolated; development and testing use synthetic data.

## Consequences

One coherent deployable reduces coordination overhead. Modules must preserve ownership boundaries and avoid cross-domain coupling. REST supports a future client without making native mobile part of V1. The team must verify platform limits, provider security and budget before deployment.

## Follow-up / verification

- Select provider(s) through separate ADR after checking requirements, costs and configurations.
- Define module contracts, migration strategy and test/CI setup.
- Test target latency and 10,000-transaction scenario; document deployment and rollback.
