"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { checkCoverage } from "@/lib/intelligence/coverage";
import type { CoverageCheck, ResearchEvent, ResearchResult, ResearchStage } from "@/lib/intelligence/types";

export type ResearchStatus = "idle" | "checking" | "none" | "running" | "ready" | "error";

/**
 * Experience research state for one journey (lives in the Explorer provider,
 * which remounts per journey). Cache lookups are free; research only runs
 * when the traveller asks. Any in-flight request is aborted when the journey
 * changes, and results for another destination are ignored.
 */
export function useExperienceResearch(destination: string, state: string) {
  const coverage: CoverageCheck = useMemo(() => checkCoverage(destination, state), [destination, state]);
  const [status, setStatus] = useState<ResearchStatus>("idle");
  const [stages, setStages] = useState<ResearchStage[]>([]);
  const [result, setResult] = useState<ResearchResult | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const checkedRef = useRef(false);

  useEffect(() => () => abortRef.current?.abort(), []);

  const accept = useCallback((r: ResearchResult | null) => r != null && r.destination === coverage.destination, [coverage.destination]);

  /** Free cache lookup, done once when Experiences is first opened. */
  const ensureChecked = useCallback(() => {
    if (checkedRef.current || coverage.status !== "covered") return;
    checkedRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("checking");
    const qs = new URLSearchParams({ destination: coverage.destination!, state: coverage.state! });
    fetch(`/api/research/experiences?${qs}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((d: { result: ResearchResult | null }) => {
        if (controller.signal.aborted) return;
        if (accept(d.result)) { setResult(d.result); setFromCache(true); setStatus("ready"); }
        else setStatus("none");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("none"); });
  }, [coverage, accept]);

  /** Runs research (one request; the server reuses a cached or in-progress run). Never retried automatically. */
  const run = useCallback(async () => {
    if (coverage.status !== "covered") return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("running");
    setStages([]);
    setError("");
    try {
      const res = await fetch("/api/research/experiences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination: coverage.destination, state: coverage.state }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) throw new Error("Research couldn't start. Please try again later.");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let done = false;
      while (!done) {
        const chunk = await reader.read();
        done = chunk.done;
        buffer += decoder.decode(chunk.value ?? new Uint8Array(), { stream: !done });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim() || controller.signal.aborted) continue;
          const e = JSON.parse(line) as ResearchEvent;
          if (e.type === "stage") setStages((s) => (s.includes(e.stage) ? s : [...s, e.stage]));
          else if (e.type === "result") {
            if (!accept(e.result)) throw new Error("Research returned results for a different destination.");
            setResult(e.result); setFromCache(e.cached); setStatus("ready");
          } else if (e.type === "error") throw new Error(e.error);
        }
      }
      if (!controller.signal.aborted) setStatus((s) => (s === "running" ? "error" : s));
      if (!controller.signal.aborted) setError((m) => m || "Research ended without a result. Please try again.");
    } catch (err) {
      if (controller.signal.aborted) return;
      setError((err as Error).message || "Research failed. Please try again later.");
      setStatus("error");
    }
  }, [coverage, accept]);

  return useMemo(
    () => ({ coverage, status, stages, result, fromCache, error, ensureChecked, run }),
    [coverage, status, stages, result, fromCache, error, ensureChecked, run],
  );
}

export type ExperienceResearch = ReturnType<typeof useExperienceResearch>;
