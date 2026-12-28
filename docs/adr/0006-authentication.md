# 0006 — Firebase Authentication and private workspace access

Accepted for personal V1. Supersedes the previous hosted login proposal and resolves ADR-0003.

Firebase handles Google, email/password, verification and recovery. PostgreSQL owns authorization and the ledger. Signed-out navigation enters sign-in. A verified EMAIL can claim the unique owner slot once. Project and UID determine ownership thereafter. Never reassign a workspace solely by email. A separately seeded student is available only with the loopback Auth Emulator and local PostgreSQL. Stop deployment if a previous identity requires migration.

Exchange fresh ID tokens on the same origin for HttpOnly cookies backed by AppSession. The idle limit is 30 minutes and the absolute limit is 24 hours. Recheck disabled status, verification, owner eligibility and token revocation on protected requests. Logout removes the browser session. Protect database backups and purge sessions after restore.

## Deployment

- Configure separate Firebase projects per environment. Enable Google and email/password, authorized domains, verification and recovery templates. Set APP_BASE_URL to the exact HTTPS origin. Set NEXT_PUBLIC_FIREBASE_PROJECT_ID, NEXT_PUBLIC_FIREBASE_API_KEY and NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN at build time. Set server-only EMAIL and use Admin Application Default Credentials. Keep emulator variables and test passwords out of deployments.
- Apply migrations with a migrator. Grant runtime access to session and request windows, identity and workspace reads/inserts, workspace setupDismissedAt updates and required ledger operations. Confirm cross-user isolation, revocation, reset and logout. Disable logging of credentials, action links, cookies and tokens.
- Unauthorized registrations can exist at Firebase without workspace access. Before inviting users, review registration controls, enable optional authenticator enrollment and recovery, and complete the security checklist.
