/**
 * Experience research API (all Northeast India destinations).
 *
 * GET  ?destination=…&state=…  → cached result or null. Never runs research (free).
 * POST { destination, state }  → runs (or reuses) research, streaming NDJSON
 *                                 ResearchEvent lines: stage… then result | error.
 *
 * Abuse/cost controls: same-origin POSTs only, input length limits, cache-first,
 * one shared run per destination, per-IP and per-instance hourly caps on fresh
 * (paid) runs. Each POST writes one "[research]" log line (see runLog.ts). Cache, run lock and limits use Upstash Redis when configured — see src/lib/intelligence/cache.ts.
 */
import { createHash } from "node:crypto";
import { RESEARCH_CONFIG } from "@/lib/intelligence/config";
import { takeRateLimit } from "@/lib/intelligence/cache";
import { lookupCachedResearch, runExperienceResearch } from "@/lib/intelligence/experienceResearch";
import { OpenAIResearchProvider } from "@/lib/intelligence/researchProvider";
import { logResearchRun } from "@/lib/intelligence/runLog";
import type { ResearchEvent } from "@/lib/intelligence/types";

export const maxDuration = 180;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/** Rate-limit key for a visitor: a hash of the IP, so the address itself is never stored (see /privacy). */
function visitorKey(req: Request): string {
  return `ip:${createHash("sha256").update(`rhinotrek-research:${clientIp(req)}`).digest("hex").slice(0, 32)}`;
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(req.url).host || new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const { coverage, result } = await lookupCachedResearch(url.searchParams.get("destination"), url.searchParams.get("state") ?? undefined);
  return json({ coverage, result });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Forbidden." }, 403);

  let body: { destination?: unknown; state?: unknown };
  try {
    const text = await req.text();
    if (text.length > 1024) return json({ error: "Request too large." }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const visitor = visitorKey(req);
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const send = (e: ResearchEvent) => {
        if (!open) return;
        try { controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`)); } catch { open = false; }
      };
      const started = Date.now();
      const outcome = await runExperienceResearch({
        destination: body.destination,
        state: body.state,
        provider: () => new OpenAIResearchProvider(),
        onStage: (stage) => send({ type: "stage", stage }),
        allowFreshRun: async () =>
          (await takeRateLimit(visitor, RESEARCH_CONFIG.rateLimit.perIpPerHour, "hour")) &&
          (await takeRateLimit("global", RESEARCH_CONFIG.rateLimit.globalPerHour, "hour")) &&
          (await takeRateLimit("global", RESEARCH_CONFIG.rateLimit.globalPerDay, "day")),
      });
      logResearchRun(outcome, Date.now() - started);
      if (outcome.ok) send({ type: "result", result: outcome.result, cached: outcome.cached });
      else send({ type: "error", error: outcome.error, code: outcome.code });
      open = false;
      try { controller.close(); } catch { /* client already gone */ }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
