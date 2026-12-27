# 0006 — Hosted authentication and private workspace access

Proposed for issue #4. Supersedes the provider decision left open in ADR-0003.
Budgety uses Auth0 Universal Login, the Next.js SDK and revocable PostgreSQL sessions.
Confirm B2C pricing for OTP, Forms, Actions, management quotas and back-channel logout before subscribing.
Firebase Identity Platform offers a no-cost allowance but its trusted-provider linking rules complicate explicit consent.
Review https://auth0.com/pricing and https://firebase.google.com/docs/auth/users before rollout.

An identity is the tenant domain and subject. An owner is the local UserIdentity.
Each owner has one private Workspace. A session is a revocable SDK record. Its random
view identifier protects against stale tabs and grants no authority on its own.
Keep the domain stable. Changing it requires a reviewed identity migration.
Logout deletes this session. Reset deletes all sessions for the subject on webhook delivery.
Sessions expire after 30 minutes idle or 24 hours total. Only foreground input refreshes idle time.
The SDK stores tokens in PostgreSQL. Restrict the runtime role to required data operations,
protect storage and backups, and purge sessions after restore. Delete provider identities
and revoke sessions before removing owners. Disable login during deletion to prevent recreation.

## Deployment and verification

1. From web run npm ci, npm run db:generate and npm run db:deploy using a migrator.
   Grant the runtime role SELECT, INSERT, UPDATE, DELETE on AppSession and RequestWindow,
   SELECT and INSERT on UserIdentity, Workspace and Category plus the ledger grants.
   Verify with the runtime connection that migrations, DDL and role changes are denied.
   Run the access suite only against a disposable database. Keep seed data separate.
2. Register an Auth0 Regular Web Application per environment. Set APP_BASE_URL to
   the exact origin, AUTH0_DOMAIN to the tenant hostname, AUTH0_CLIENT_ID,
   AUTH0_CLIENT_SECRET and AUTH0_SECRET (32 random bytes as hex). Use HTTPS in production.
   Allow only /auth/callback and logout to / on that origin. Configure /auth/backchannel-logout
   for signed logout notifications where supported. Disable refresh grants and silent login.
3. Enable open database signup, verification email, Universal Login password recovery,
   Google social login, SMTP, breached-password checks, bot and brute-force protection.
   Use single-use reset tickets with a 15-minute lifetime. Configure optional OTP with
   recovery codes and enable factor customization. Bind web/auth0/post-login.js
   to Login with DOMAIN and dedicated LOOKUP_ID and LOOKUP_SECRET (read:users).
   Use a hosted opt-in Form before this Action to set app_metadata.enable_totp
   after consent. Require OTP for enrolled users on both connections. Test verification
   resend, recovery codes, and declined enrollment. Never grant access on failed lookup.
4. Bind web/auth0/password-reset.js to Post Change Password. Set RESET_URL to the
   HTTPS /reset-event URL and share a separate random RESET_EVENT_SECRET (at least 32 bytes).
   Alert on Action failure and replay failed revocations through a trusted operator.
   This trigger is asynchronous. Measure delivery before launch and block release if
   immediate invalidation cannot be demonstrated. Keep prompt=login enabled.
5. For explicit Google linking, use the same Google OAuth web client as the Auth0
   Google connection, register /connect-google at the app origin as an additional callback,
   set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET and create a separate management client
   LINK_CLIENT_ID and LINK_CLIENT_SECRET with update:users only. Enable NEXT_PUBLIC_GOOGLE_LINK=true
   before building. Sign in with the original password, then Settings → Connect Google.
   After five minutes sign in again and repeat. Require matching verified addresses,
   a fresh Google authorization, and an unused secondary identity. Verify the primary
   subject, MFA enrollment and workspace survive. Escalate two existing workspaces to support.
6. Set edge request bounds of 64 KiB on mutation and webhook routes and throttle auth
   starts and callbacks. Disable query, body, cookie, authorization and referrer logging.
   Alert on aggregate spikes in 401/403/429/5xx and reset delivery failures. Check alerts
   using synthetic requests and inspect for sensitive data before allowing financial records.
   Run two-browser tests for sign-up races, invalid/reused reset links, Google collision,
   canceled linking, MFA, wrong origin, stale tabs, browser back, revoked sessions,
   and provider/database outage. Verify sign-out and password reset across devices.
   Record redacted results in issue #4. Live REST routes require the separate replay work.
