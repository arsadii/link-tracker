# Sync Click Insert (no queue) for MVP

`GET /{slug}` does `SELECT Link WHERE lower(slug)=?` then sync `await INSERT Click {linkId, slug, timestamp}` before `302` redirect. No Redis/QStash queue. Keeps analytics real-time and infra minimal (single Neon write 20-50ms) for low traffic MVP. Queue (`LPUSH` + worker batch) would cut hot path to <15ms but adds Upstash + cron complexity; deferred until traffic exceeds 1k req/s or Neon writes become bottleneck.
