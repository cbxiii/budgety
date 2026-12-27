# ADR-0005 — Host fictional previews and automatically release verified main commits

- Date: 2026-12-26
- Status: Accepted design, hosted verification pending

## Context

Budgety is a personal noncommercial Next.js application with one human maintainer, assisted by agents. Deployment timing follows the amendment below. Real user admission remains a separate owner decision.

## Alternatives

Local PostgreSQL alone cannot demonstrate hosted isolation. Two Supabase Free projects would consume both active slots and require managed exports for portable recovery. Neon branches allow an isolated upgrade and restore rehearsal without copying production. Neon Auth evaluation follows ADR 0003 and requires verification, recovery, MFA, immediate session revocation and two-user isolation.

## Decision

Use Vercel Hobby with private previews and two separate Neon Free projects. Use fictional records in preview and disposable tests. Keep production empty of user data until explicitly opened. Next.js owns authorization and Prisma accesses application data. Keep the Data API and public signup disabled. Evaluate identity separately. Use owner-only merges and automatic production promotion for compatible changes. Unknown SQL requires review.

## Consequences

Start at $0. The total ceiling is $25/month including email, CI, backup, hosting and database. No paid changes without owner approval. Disable overages, stop at limits, and alert the maintainer. Accept pauses and cold starts. Verify pricing, free project and branch capacity, Vercel private access, recovery limits, TLS, at-rest encryption and role separation before enabling deployments. Provider review links include [Vercel](https://vercel.com/docs/plans/hobby), [Neon](https://neon.com/pricing) and [Supabase](https://supabase.com/pricing).

## Follow-up / verification

Use the [release runbook](../releases.md). The maintainer owns access and recovery. Agents use separate identities with read-only reports, scoped fictional checks and fork PRs. Reserve administrative access, sensitive releases, production restores and deletions for the owner. Recheck the controls after provider, workflow or schema changes. Full authentication remains a separate M1 gate.

## Amendment — owner-only fictional launch

During V1 development, use local Docker PostgreSQL and require CI on pull requests. Merges can proceed without hosted verification. At the end of V1, once features are complete, enable Vercel Git for one protected main preview and verify access before using it. Reserve production for later. One Neon preview project holds the fictional workspace. Once hosting is enabled, apply reviewed preview migrations manually before merging and keep runtime privileges limited to application data. See the [launch checklist](../setup-resume.md).

Before admitting real data, implement managed identity, per-workspace authorization, an empty isolated production database and verified restore drills. Choose a read-only bank provider after checking bank coverage and cost. Exercise hosted consent in its sandbox, keep tokens encrypted server-side, support revocation and disconnect, and route repeat-safe transaction imports through the ledger with reconciliation. Never promote the fictional workspace.
