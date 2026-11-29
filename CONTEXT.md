# Affiliate Tracker

Short-link service useful for affiliate marketing where authenticated Users (marketed as affiliates) create branded redirects and track click performance.

> Affiliate is a marketing synonym for User — not a distinct entity. No affiliate commission or payout model is in scope.

## Language

**User**:
An account that owns `Link`s. Created via public signup with `email (unique)`, `name`, `passwordHash`.

**EmailVerification**:
Confirmed ownership of a `User`'s `email`, recorded by `emailVerifiedAt` (`NULL` until confirmed). An unverified `User` cannot log in or reach the dashboard. A `VerificationToken` is single-use (claimed by `DELETE ... RETURNING`), expires after 24 hours, and is replaced when a new link is requested.
_Avoid_: activation, confirmed email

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
A persisted analytics row per redirect visit. `Click { linkId, slug (denormalized), timestamp, country?, region?, city?, latitude?, longitude?, referer?, source, utmSource?, utmMedium?, utmCampaign?, deviceType, browser, browserVersion?, os?, osVersion?, isBot, userAgent? }` where `source ∈ {instagram, tiktok, facebook, x, youtube, linkedin, whatsapp, telegram, direct, other}`, `deviceType ∈ {mobile, desktop, tablet, bot}`, `browser ∈ {chrome, firefox, safari, edge, opera, samsung, other}`; `?` fields are `NULL` when unknown (pre-enrichment clicks or header absent).
_Avoid_: hit, visit

**Geo**:
The city-level location attached to a `Click`: `country` (ISO code), `region`, `city`, `latitude`, `longitude`; all nullable, `NULL` means unknown.
_Avoid_: ip location, geolocation, geoip

**Social Source**:
The canonical traffic origin for a `Click`: `source` resolved by normalized `utm_source` override then `referer` host map, with raw `referer` and `utmSource`, `utmMedium`, `utmCampaign` preserved. `direct` when both absent, `other` when unrecognized.
_Avoid_: channel, referrer, utm

**Device**:
The visitor form factor for a `Click`: `deviceType` (`mobile|desktop|tablet|bot`), `os`, `osVersion`, and `isBot` flag derived from `User-Agent` via `ua-parser-js`.
_Avoid_: platform, form factor

**Browser**:
The visitor browser family for a `Click`: `browser` (`chrome|firefox|safari|edge|opera|samsung|other`), `browserVersion`, and raw `userAgent` truncated to 500 chars; `other` when unrecognized and `bot` forces `isBot=true`.
_Avoid_: user agent, UA, client

**QrCode**:
A scannable encoding of a `Link`'s `ShortUrl` (not `TargetUrl`). Derived on-demand per `Link` — not persisted — and exported as transparent `PNG` or `SVG` for download.
_Avoid_: barcode, qr image, qr
