# Vitest + Playwright TDD seams and conventions

Setup TDD memakai Vitest 3.x + jsdom + @testing-library/react + coverage v8 untuk unit/integration, dan Playwright + chromium untuk E2E `GET /{slug} 302` dan `proxy.ts` gate. Konvensi colocated `*.test.ts` di sebelah source (`lib/slug.test.ts`, `app/[slug]/route.test.ts`), `*.integration.test.ts` terpisah untuk real Neon DB, `e2e/` untuk Playwright. Mock hanya di boundary `vi.mock('@/lib/db')` + `next/headers` + fake timers untuk `*.test.ts`; `*.integration.test.ts` pakai `DATABASE_URL` real branch (jalan via `pnpm test:integration`, tidak blocking loop harian). Threshold coverage v8 `70% lines` global, `100%` untuk `lib/slug.ts` & `lib/url.ts` (critical regex + private IP), `70%` per-file dianggap cukup karena seams berbasis file. Scripts `test`/`test:watch`/`test:coverage`/`test:integration`/`e2e`/`e2e:ui`/`typecheck`, pre-commit ringan `husky + lint-staged` hanya `eslint --fix` + `tsc --noEmit` (tanpa `vitest` di hook agar loop `red→green` tidak terganggu). Vitest dipilih atas Jest (native Vite, lebih cepat, align `spec.md:58` yang sudah lock Vitest untuk `lib/slug/url/definitions`) dan Bun test (belum kompatibel pnpm+Next 16 toolchain); jsdom atas happy-dom (kompatibel Testing Library, Next docs refer jsdom).

**Update (2026-11):** PR CI gate ditambahkan di `.github/workflows/ci.yml` (lint + `vitest run --reporter=verbose` on `pull_request`), menggantikan keputusan awal "no CI gate". Pre-commit tetap ringan (lint-staged + typecheck) agar loop `red→green` lokal tidak terganggu.

## Seams yang di-confirm

- Pure lib: `lib/slug.ts` (regex `^[a-z0-9]([a-z0-9-]{1,30}[a-z0-9])?$` 3–32, reserved, case-insensitive), `lib/url.ts` (`https:` + private IP), `lib/definitions.ts` (zod)
- Tertinggi: `app/[slug]/route.ts` handler mock `lib/db.ts`
- Kedua: Server Actions `createLink`/`updateLink`/`deleteLink` mock `db+session`
- Ketiga: dashboard aggregation `date_trunc('day', timestamp)` fill 0

`CONTEXT.md` tetap domain-only (tidak tambah istilah Seam/Slice per `CONTEXT-FORMAT.md:29`), keputusan teknik dicatat di sini.
