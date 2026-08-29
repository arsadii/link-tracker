# Neon Postgres + Drizzle over Prisma/Mongoose

Neon Postgres chosen with Drizzle ORM (`@neondatabase/serverless` http + `drizzle-orm/neon-http`) for `users`, `links`, `clicks` with FK cascade and `lower(slug)` unique index. Postgres gives natural `date_trunc('day', timestamp)` time-series, `ON DELETE CASCADE` for Click cleanup, and Neon branching for dev/prod without managing Atlas. Drizzle is lighter than Prisma (no engine binary) and fits Next 16 server-only `lib/db.ts`; Prisma would add generate step and larger bundle. Mongoose rejected — no document nesting needed.
