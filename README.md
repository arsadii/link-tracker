# Affiliate Tracker

> Short branded links with built-in click analytics for affiliate marketers.

Affiliate Tracker is a Next.js application that lets authenticated users create short redirect links (`/{slug}` → `https://...`) and track click performance with rich analytics. No commission or payout model — it's a pure link-tracking tool.

## About

Affiliates sign up, create short links with a custom slug pointing to a target URL, then share those short links. Every visit to a short link is recorded as a `Click` with geo, device, browser, and social-source enrichment, and surfaced as time-series charts and breakdowns in a dashboard.

### Domain concepts

| Concept | Description |
| --- | --- |
| **User** | Account with `email`, `name`, `passwordHash`. |
| **EmailVerification** | Confirmed email ownership (`emailVerifiedAt`); required before login or dashboard access. |
| **Link** | A short alias (`Slug`) that redirects to a `TargetUrl`, owned by a `User`. |
| **Slug** | Lowercase `a-z0-9` + hyphen, 3–32 chars, globally unique, immutable after creation. |
| **TargetUrl** | Must be `https:` only; private IPs are blocked. |
| **Click** | One analytics row per redirect visit with enrichment data. |
| **QrCode** | Derived on demand per `Link` (PNG/SVG), encodes the `ShortUrl` so scans count as tracked clicks. |

## Features

- **Public landing page** explaining the service with signup/login CTAs.
- **Email/password authentication** — bcrypt-hashed passwords, JWT session cookies (`httpOnly`, 7-day expiry).
- **Email verification** — single-use 24-hour token links; unverified accounts can't log in or use the dashboard. Links are printed to the server console (no email provider configured); resend invalidates older links.
- **Link CRUD** — create short links with validated slugs and target URLs; update the target URL (slug is immutable); delete links (cascades to clicks).
- **Redirect with click tracking** — `GET /{slug}` does a case-insensitive lookup, inserts a `Click` row, then issues a `302` redirect. Reserved slugs return `404`.
- **Click analytics** — time-series charts (7d / 30d) with honest zero-fill, plus breakdowns for top cities, social sources, devices, and browsers. Global and per-link views.
- **QR code generation** — client-side transparent PNG (512×512) and SVG.
- **Dashboard** — stat cards (total links, window clicks, avg/day), create form, links table with pagination (10 per page), inline edit, delete, copy, and QR button.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router) + React 19 |
| Styling | Tailwind CSS v4 |
| Database | Neon Postgres (serverless) |
| ORM | Drizzle ORM |
| Auth | JWT (`jose`) + `bcryptjs` |
| Validation | Zod v4 |
| QR codes | `qrcode.react` |
| UA parsing | `ua-parser-js` |
| Testing | Vitest + Playwright |
| Lint/Format | ESLint 9 + Husky + lint-staged |
| Package manager | pnpm 10 |

## Prerequisites

- Node.js >= 18
- pnpm (`corepack enable` or `npm i -g pnpm`)
- A Neon Postgres database (or any compatible Postgres) with `DATABASE_URL`

## Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

| Variable | Purpose | Example |
| --- | --- | --- |
| `DATABASE_URL` | Neon Postgres connection string | `postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require` |
| `SESSION_SECRET` | HS256 JWT signing secret (min 32 chars) | generate with `openssl rand -base64 32` |
| `APP_URL` | Optional public origin used in verification links; otherwise derived from request headers | `https://links.example.com` |

> Never commit your real `.env`. `SESSION_SECRET` must be at least 32 characters.

## Installation

```bash
pnpm install
```

## Database Setup

Generate and apply the schema with Drizzle Kit:

```bash
pnpm db:generate   # generate migrations from lib/schema.ts
pnpm db:migrate    # apply migrations (tsx scripts/migrate.ts)
```

For quick iteration without a migration history, you can push the schema directly:

```bash
pnpm db:push
```

Open Drizzle Studio to inspect data:

```bash
pnpm db:studio
```

## Development

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production

```bash
pnpm build
pnpm start
```

## Testing

```bash
pnpm test                 # run unit tests (Vitest)
pnpm test:watch           # watch mode
pnpm test:coverage        # coverage (70% thresholds)
pnpm test:integration     # integration tests (node env)
pnpm e2e                  # Playwright against the running dev server
pnpm e2e:ui               # Playwright UI mode
```

There is also a DB-level smoke test (signup → create → click → analytics):

```bash
pnpm tsx scripts/smoke.ts
```

## Lint / Type Check

```bash
pnpm lint
pnpm typecheck
```

## Project Structure

```
app/                          Next.js App Router pages & layouts
  (auth)/                     login, signup & verify-email pages/forms
  (dashboard)/                authenticated dashboard area
  [slug]/route.ts             GET /{slug} redirect + click insert
  api/auth/verify-email/route.ts  GET token link → verify + create session
lib/                          core logic: db, schema, auth, session, verification, links, analytics, enrichment
docs/adr/                     Architecture Decision Records
e2e/                          Playwright end-to-end tests
scripts/                      migration & smoke-test scripts
proxy.ts                     middleware gating /dashboard routes
```

## Usage / How It Works

1. **Sign up** at `/signup`, then open the verification link printed in the server console. Unverified accounts can request a new link at `/verify-email`; once verified, **log in** at `/login`.
2. **Create a short link** in the dashboard with a custom `slug` (3–32 chars, lowercase `a-z0-9` and `-`) and an `https://` target URL.
3. **Share the short URL**, e.g. `https://yourdomain.com/mylink`. Every visit is tracked and redirected.
4. **View analytics** — clicks over time (7d/30d), top cities, social sources, devices, and browsers. Open a link's detail page for per-link stats.
5. **Generate QR codes** (PNG/SVG) that encode the short URL so scans are tracked too.
6. **Edit the target URL** if needed (the slug can't change). **Delete** a link to remove it and its clicks.

Reserved slugs (`admin`, `api`, `login`, `signup`, `dashboard`, etc.) are blocked, and private/localhost target URLs are rejected to prevent SSRF.

## Scripts Reference

| Script | Description |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm start` | Start the production server |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest (unit) |
| `pnpm test:watch` | Vitest watch mode |
| `pnpm test:coverage` | Vitest with coverage |
| `pnpm test:integration` | Integration tests |
| `pnpm e2e` | Playwright E2E |
| `pnpm e2e:ui` | Playwright UI mode |
| `pnpm db:generate` | Generate Drizzle migrations |
| `pnpm db:push` | Push schema directly to DB |
| `pnpm db:migrate` | Run migration script |
| `pnpm db:studio` | Drizzle Studio |
| `pnpm tsx scripts/smoke.ts` | DB smoke test |

## Deployment

Deploy to Vercel or any Node.js host:

1. Set `DATABASE_URL` and `SESSION_SECRET` (and optionally `APP_URL`) as environment variables.
2. Run `pnpm build` (the host usually does this automatically).
3. Run `pnpm db:migrate` (or `db:push`) once against your production database.
4. Start the app with `pnpm start`.

On Vercel, set the environment variables in the project settings and use the default Next.js build/start commands.

## Contributing

- Run `pnpm lint` and `pnpm test` before committing.
- Husky's pre-commit hook runs `eslint --fix` on staged `*.{ts,tsx,js,jsx}` files.
- Domain conventions live in `CONTEXT.md`; architecture decisions in `docs/adr/`.

## License

All rights reserved.
