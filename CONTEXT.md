# Affiliate Tracker

Short-link service useful for affiliate marketing where authenticated Users (marketed as affiliates) create branded redirects and track click performance.

> Affiliate is a marketing synonym for User — not a distinct entity. No affiliate commission or payout model is in scope.

## Language

**User**:
An account that owns `Link`s. Created via public signup with `email (unique)`, `name`, `passwordHash`.

**Link**:
A short alias that redirects to a `TargetUrl`. Owned by a `User` via `userId`. Identified by a globally unique case-insensitive `Slug`. `Slug` is immutable after creation; only `TargetUrl` is editable.

**Slug**:
Root-level path segment under `/{slug}` (e.g. `/promo`). Lowercase `a-z0-9` + hyphen, 3–32 chars, `^[a-z0-9]([a-z0-9-]{1,30}[a-z0-9])?$`. Globally unique case-insensitive, stored lowercase. Reserved set blocked: `admin, api, _next, favicon.ico, login, signup, dashboard, links, _vercel, .well-known`.
_Avoid_: code, alias

**TargetUrl**:
The destination URL a `Link` redirects to. Must be `https:` only, validated via `new URL()`. Private IP ranges blocked.
_Avoid_: destination, longUrl

**ShortUrl**:
The absolute public address of a `Link`: `https://<origin>/{slug}`.

**Click**:
A persisted analytics row per redirect visit. `Click { linkId, slug (denormalized), timestamp }`.
_Avoid_: hit, visit
