# Email Verification with Single-Use DB Tokens (Console Delivery)

Signup creates a `User` but no session: the user is sent to `/verify-email` and must open a 24-hour link before login or `/dashboard` is allowed. `login` refuses unverified users, and `verifySession()` in the DAL is the authoritative gate (the `proxy.ts` cookie check is only optimistic). Resend issues a fresh token and invalidates earlier links.

Tokens are random 32-byte values stored in `verification_tokens` as SHA-256 hashes, never raw. Verification claims a row with `DELETE ... RETURNING` gated on `expiresAt > now()`, so concurrent clicks on the same link can't both verify, and the raw token can't be replayed. Consuming the token sets `users.emailVerifiedAt` and creates the session.

Delivery is console-only: `lib/verification-email.ts` logs the link on the server. No email provider dependency is added for this workshop project; replacing that one function with a real provider is the integration seam. The link's origin comes from `APP_URL` when set, otherwise forwarded headers.

**Alternatives considered:**

- Signed JWT link: no table, but no revocation on resend and no single-use guarantee without extra state; ADR-0004 deliberately keeps `jose` for sessions only.
- Auth.js: would add an adapter and config for a flow custom code already handles (see ADR-0004).

**Consequences:**

- Schema change: `users.emailVerifiedAt` plus `verification_tokens`; existing databases need `pnpm db:push`.
- Existing sessions from before this change fail the DAL gate until their email is verified; affected users can request a link at `/verify-email`.
- Verification links appear in server logs, so this is not suitable for production without swapping in a real email sender.
