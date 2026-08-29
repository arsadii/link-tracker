# Root `/{slug}` via `app/[slug]/route.ts`

Short links live at root `/{slug}` served by `app/[slug]/route.ts` `GET` handler (`dynamic='force-dynamic'`, Node runtime), not `app/[slug]/page.tsx`. Filesystem routes (`/dashboard`, `/login`, `/_next`, `/api`) win over dynamic via Next precedence, so reserved slugs are blocked at write time and checked in handler (404 on reserved). Alternative `/r/{slug}` would avoid collisions but is less brandable for affiliate sharing.
