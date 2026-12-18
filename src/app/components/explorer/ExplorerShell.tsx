"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowLeft, List, Map as MapIcon } from "lucide-react";
import RhyeChat, { RhinoIcon } from "../RhyeChat";
import { AdjustTripBar, LoadingState, TripResults, buildRhyeTripContext } from "../TripPlannerForm";
import { validateJourney } from "@/lib/explorer/journey";
import { parseTripPreferences } from "@/lib/trip/request";
import { ExplorerProvider, useExplorer } from "./ExplorerContext";
import { PANEL_ID, tabId } from "./ExplorerNav";
import { useExplorerMapData } from "./useExplorerMapData";
import SpatialTopBar from "./spatial/SpatialTopBar";
import SpatialNav from "./spatial/SpatialNav";
import SpatialTransport from "./spatial/SpatialTransport";
import styles from "./spatial/spatial.module.css";
import HotelsSection from "./sections/HotelsSection";
import ExperiencesSection from "./sections/ExperiencesSection";
import TripsSection from "./sections/TripsSection";

const SpatialMap = dynamic(() => import("./spatial/SpatialMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-[#eef1ec]" role="status">
      <span className="text-[13px] text-ink-muted">Loading map…</span>
    </div>
  ),
});

/** Results panel width on desktop, as a share of the space beside the rail. */
const SPLIT = { min: 32, max: 58, initial: 40, step: 2 };

/**
 * Travel Explorer. The journey (from/to), section and trip preferences live
 * in the URL; everything for one journey lives in a provider keyed on it.
 */
export default function ExplorerShell({ rhyeEnabled = false }: { rhyeEnabled?: boolean }) {
  const params = useSearchParams();
  const check = validateJourney(params.get("from") ?? "", params.get("to") ?? "");

  if (!check.ok) {
    return (
      <div className="min-h-screen bg-surface px-5 pt-24 text-center">
        <h1 className="text-[1.4rem] font-bold text-ink">We couldn&apos;t open this journey</h1>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-ink-muted">{check.error}</p>
        <Link href="/plan-a-trip" className="mt-7 inline-flex rounded-full bg-brand px-6 py-3 text-[15px] font-semibold text-white hover:bg-brand-hover">
          New search
        </Link>
      </div>
    );
  }

  const { origin, destination } = check;
  return (
    <MotionConfig reducedMotion="user">
    <ExplorerProvider
      key={`${origin}|${destination.name}`}
      origin={origin}
      destination={destination}
      initialRequest={{
        origin,
        destination: destination.state,
        place: destination.name,
        ...parseTripPreferences((k) => params.get(k)),
      }}
    >
      <Workspace rhyeEnabled={rhyeEnabled} />
    </ExplorerProvider>
    </MotionConfig>
  );
}

/** rhyeEnabled comes from the RHYE_ENABLED server flag; off hides the RHYE button and chat. */
function Workspace({ rhyeEnabled }: { rhyeEnabled: boolean }) {
  const ex = useExplorer();
  const { origin, destination, section, trip, dossierOpen, mobileView, setMobileView } = ex;
  const [rhyeOpen, setRhyeOpen] = useState(false);
  const map = useExplorerMapData(ex);
  const panelRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(SPLIT.initial);
  const [dragging, setDragging] = useState(false);

  useEffect(() => { panelRef.current?.scrollTo({ top: 0 }); }, [section]);

  const clamp = (v: number) => Math.min(SPLIT.max, Math.max(SPLIT.min, v));
  const fromPointer = useCallback((clientX: number) => {
    const row = rowRef.current?.getBoundingClientRect();
    if (row) setSplit(clamp(((clientX - row.left) / row.width) * 100));
  }, []);

  function onDividerKey(e: React.KeyboardEvent) {
    const keys: Record<string, number> = { ArrowLeft: -SPLIT.step, ArrowRight: SPLIT.step };
    if (e.key in keys) { e.preventDefault(); setSplit((v) => clamp(v + keys[e.key]!)); }
    else if (e.key === "Home") { e.preventDefault(); setSplit(SPLIT.min); }
    else if (e.key === "End") { e.preventDefault(); setSplit(SPLIT.max); }
    else if (e.key === "Enter") { e.preventDefault(); setSplit(SPLIT.initial); }
  }

  const rhyeContext = trip.plan
    ? buildRhyeTripContext(trip.plan, trip.context)
    : { origin, destination: destination.name, state: destination.state, exploring: section };

  const rhye = rhyeEnabled ? (
    <>
      <AnimatePresence>
        {!rhyeOpen && (
          <motion.button
            key="rhye-fab"
            type="button"
            onClick={() => setRhyeOpen(true)}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.18 }}
            aria-label="Ask RHYE"
            className={`print-hide fixed right-4 z-[640] flex h-14 w-14 items-center justify-center rounded-full bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:bottom-6 lg:right-6 ${
              dossierOpen ? "bottom-5" : "bottom-[84px]"
            }`}
            style={{ boxShadow: "0 4px 18px rgba(36,84,56,0.32)" }}
          >
            <RhinoIcon size={30} />
          </motion.button>
        )}
      </AnimatePresence>
      <RhyeChat open={rhyeOpen} onClose={() => setRhyeOpen(false)} tripContext={rhyeContext} />
    </>
  ) : null;

  if (dossierOpen) {
    const place = destination.name === destination.state ? destination.name : `${destination.name}, ${destination.state}`;
    return (
      <div className="min-h-screen bg-surface">
        <div className="print-hide sticky top-0 z-[650] border-b border-line bg-surface">
          <div className="flex items-center gap-3 px-4 lg:px-6 py-3">
            <button
              type="button"
              onClick={ex.closeDossier}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-[14px] font-medium text-ink hover:bg-sage transition-colors focus-visible:outline-2 focus-visible:outline-brand"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to explorer
            </button>
            <span className="truncate text-[14px] text-ink-muted">{origin} → {place}</span>
          </div>
        </div>
        {trip.status === "loading" || !trip.plan ? (
          <LoadingState origin={origin} place={destination.name} />
        ) : (
          <>
            <AdjustTripBar key={JSON.stringify(trip.request)} request={trip.request} context={trip.context} onRegenerate={ex.generateTrip} />
            <TripResults
              plan={trip.plan}
              context={trip.context}
              onReset={() => { ex.closeDossier(); trip.reset(); }}
              onAskRhye={rhyeEnabled ? () => setRhyeOpen(true) : undefined}
            />
          </>
        )}
        {rhye}
      </div>
    );
  }

  const selectedOnMap = ex.selectedMarkerId ? map.aliases[ex.selectedMarkerId] ?? ex.selectedMarkerId : null;

  return (
    <div className={`${styles.root} flex h-[100dvh] flex-col overflow-hidden bg-workspace`} style={{ "--results-w": `${split}%` } as React.CSSProperties}>
      <SpatialTopBar key={`${origin}|${destination.name}`} origin={origin} destination={destination.name} />

      <div className="flex min-h-0 flex-1">
        <SpatialNav variant="rail" />

        <div ref={rowRef} className={`flex min-w-0 flex-1 ${dragging ? "select-none" : ""}`}>
          <main
            ref={panelRef}
            id={PANEL_ID}
            role="tabpanel"
            aria-labelledby={tabId(section, "rail")}
            tabIndex={-1}
            className={`${mobileView === "map" ? "hidden lg:block" : ""} ${styles.results} min-h-0 min-w-0 overflow-y-auto bg-surface-alt`}
          >
            <div className="mx-auto max-w-[680px] px-5 pb-40 pt-7 lg:px-8 lg:pb-14">
              {section === "transport" && <SpatialTransport />}
              {section === "hotels" && <HotelsSection />}
              {section === "experiences" && <ExperiencesSection />}
              {section === "trips" && <TripsSection />}
              <p className="mt-12 border-t border-line pt-4 text-[12px] text-ink-muted">
                <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">Privacy</Link>
                {" · "}
                <Link href="/privacy#affiliate-disclosure" className="underline underline-offset-2 hover:text-ink">Affiliate disclosure</Link>
              </p>
            </div>
          </main>

          {/* Resizable divider (desktop): drag, or arrow keys; Home/End for the limits, Enter to reset to 40:60. */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize results and map"
            aria-controls={PANEL_ID}
            aria-valuemin={SPLIT.min}
            aria-valuemax={SPLIT.max}
            aria-valuenow={Math.round(split)}
            aria-valuetext={`Results ${Math.round(split)}%, map ${100 - Math.round(split)}%`}
            tabIndex={0}
            data-dragging={dragging}
            className={`${styles.divider} hidden shrink-0 lg:block`}
            onKeyDown={onDividerKey}
            onDoubleClick={() => setSplit(SPLIT.initial)}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDragging(true); }}
            onPointerMove={(e) => { if (dragging) fromPointer(e.clientX); }}
            onPointerUp={(e) => { e.currentTarget.releasePointerCapture(e.pointerId); setDragging(false); }}
            onPointerCancel={() => setDragging(false)}
          >
            <span className={styles.dividerGrip} aria-hidden="true" />
          </div>

          <section
            aria-label="Map"
            className={`${mobileView === "list" ? "hidden lg:block" : ""} relative min-h-0 min-w-0 flex-1 pb-[70px] lg:pb-0 ${dragging ? "pointer-events-none" : ""}`}
          >
            <SpatialMap markers={map.markers} line={map.line} includeRegion={map.includeRegion} selectedId={selectedOnMap} onSelect={(id) => ex.setSelectedMarkerId(id)} />
          </section>
        </div>
      </div>

      <SpatialNav variant="bar" />

      {/* Phones: List / Map, above the tab bar and clear of the RHYE button */}
      <div className="fixed bottom-[84px] left-1/2 z-[640] -translate-x-1/2 lg:hidden">
        <div role="group" aria-label="View" className="lg-glass flex rounded-full p-1">
          {(["list", "map"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={mobileView === v}
              onClick={() => setMobileView(v)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-brand ${
                mobileView === v ? "bg-[#1F4A33] text-white" : "text-ink"
              }`}
            >
              {v === "list" ? <List size={15} aria-hidden="true" /> : <MapIcon size={15} aria-hidden="true" />}
              {v === "list" ? "List" : "Map"}
            </button>
          ))}
        </div>
      </div>

      {rhye}
    </div>
  );
}
