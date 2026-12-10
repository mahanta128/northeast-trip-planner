# Storage routing

One rule decides where data lives. Server-side only — none of these
credentials may reach the browser.

| Data | Store | Module |
|---|---|---|
| Short-lived: caches with a TTL, rate-limit counters, run locks | Upstash Redis | `src/lib/intelligence/cache.ts` |
| Permanent records: research runs (later: saved trips, knowledge base) | Supabase Postgres | `src/lib/storage/supabase.ts` |

Reads go hot → durable: Redis first; on a miss, the newest still-valid
record from Supabase, which is copied back into Redis.

Both stores are optional at runtime:
- No Redis variables → in-memory cache (local dev and tests only).
- No Supabase variables → nothing is archived; research still works.
- Supabase errors never block a request; Redis errors fail closed for
  paid work (see cache.ts).

Schema lives in `supabase/migrations/`. Tables have Row Level Security on
with no public policies, so only the server's secret key can read or write.
