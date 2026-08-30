# QR per Link — client-only, ShortUrl payload, PNG/SVG transparent

Every `Link` needs an auto-generated QR for offline print/share (`Link` `lib/schema.ts:22`, `ShortUrl` `CONTEXT.md:23`, `Slug` immutable). Decision: encode `ShortUrl` (`https://<origin>/{slug}` via `window.location.origin`) not `TargetUrl` so scan still hits `GET /{slug}` `app/[slug]/route.ts:11` and counts as `Click` with enrichment `lib/enrichment.ts`, and QR stays valid after `TargetUrl` edit. Client-only generation (no `GET /api/qr/{slug}`) — PNG via hidden `<canvas>` with `clearRect` (transparent, no `fillRect('#fff')`) → `toBlob('image/png')`, SVG via `XMLSerializer` without `<rect fill>` → `Blob('image/svg+xml')`; both triggered by `URL.createObjectURL` + `a[download="{slug}-qr.{png,svg}"]`. Library `qrcode.react` (or `qrcode`) with `size 512`, `ECC M`, `margin 4`, `fg #000` on transparent; `qr-code-styling` rejected for v1 (bundle ~50kB, logo support not needed). Owner-only in dashboard (`verifySession()` `lib/dal.ts`, `links.userId` check `lib/links.ts:108`) — no public `/qr/{slug}` route. `QrCode` is derived view, no table/migration, defined in `CONTEXT.md`.

## Decisions Q1–Q6

- **Q1 Payload — ShortUrl:** `lib/qr.ts:buildShortUrl(origin, slug)` returns `${origin}/${slug}` (origin from `window.location.origin`, fallback `headers().get('host')` if SSR). Rejected `TargetUrl` — would bypass `Click` tracking and break on retarget.
- **Q2 Client-only:** No server API in v1; keeps `force-dynamic` `app/[slug]/route.ts:8` light and avoids CDN/cache/rate-limit. Hybrid/server deferred until embed/OG need.
- **Q3 Placement — Actions + Card + detail → Dialog:** `QrButton` in `app/(dashboard)/dashboard/page.tsx:214` table `Actions`, `app/(dashboard)/components/LinkCard.tsx:50`, and `app/(dashboard)/dashboard/[slug]/page.tsx:113` header. Click opens `QrDialog` (preview 256px + `Download PNG` / `Download SVG`); rejected inline per-row QR (crowded) and detail-only (2 clicks).
- **Q4 Spec — 512 M 4 transparent:** `QR_SIZE=512`, `ECC M`, `margin 4`, `fg #000` on transparent. PNG `ctx.clearRect(0,0,w,h)` before draw; SVG `bgColor="transparent"` no white rect; filename `{slug}-qr.{png,svg}` via `getQrDownloadFilename`. Single size v1 (SVG remains vector, scales for print); picker 256/1024 deferred.
- **Q5 Owner-only:** Dashboard gated `verifySession()`; no public `GET /qr/{slug}`. Rejected public hotlink — would leak slug enumeration and need caching.
- **Q6 Polos v1:** Black-on-transparent only; Cobalt accent and center logo deferred (would need `ECC H` and scan tests). Keeps `Q6` simple and print-safe (works on white and colored flyers).

## Consequences

`QrCode` term added to `CONTEXT.md`; no `clicks`/`links` schema change. Bundle +~15–25kB gzip (spike `qrcode.react` vs `qrcode` at implementation, pick lighter). Download via object URL — no storage, no cleanup cron. Transparent PNG/SVG verified by unit (no `fill="#fff"` in serialized SVG) and Playwright `download` event. Future v2 can add `/api/links/{slug}/qr` or color/logo without breaking `ShortUrl` contract.
