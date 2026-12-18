import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import ExplorerShell from "../components/explorer/ExplorerShell";
import { isRhyeEnabled } from "@/lib/flags/rhye";

export const metadata: Metadata = {
  title: "Travel Explorer — Rhinotrek",
  description: "Transport, stays, experiences and trips for your Northeast India journey.",
};

type Params = { [key: string]: string | string[] | undefined };

/**
 * /explore?from=…&to=…[&section=transport|hotels|experiences|trips]
 * The Explorer reads its state from the URL on the client (so section
 * switches and new searches don't reload the page); this server page only
 * sends visitors without a journey back to the homepage.
 */
export default async function ExplorePage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const has = (k: string) => {
    const v = params[k];
    return Boolean((Array.isArray(v) ? v[0] : v)?.trim());
  };
  if (!has("from") || !has("to")) redirect("/plan-a-trip");

  return (
    <Suspense fallback={<div className="min-h-screen bg-workspace" />}>
      <ExplorerShell rhyeEnabled={isRhyeEnabled()} />
    </Suspense>
  );
}
