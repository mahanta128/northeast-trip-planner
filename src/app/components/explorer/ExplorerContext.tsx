"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import type { ResolvedDestination } from "@/lib/places/northeast";
import { parseSection, type ExplorerSection } from "@/lib/explorer/journey";
import { resolveCoordsExact } from "@/app/lib/geo";
import type { TripRequest } from "@/lib/trip/request";
import { useTripGenerator, type TripGenerator } from "../TripPlannerForm";
import { useExperienceResearch, type ExperienceResearch } from "./useExperienceResearch";

export type LatLng = [number, number];

export interface MapMarker {
  id: string;
  coords: LatLng;
  /** Short text inside the marker, e.g. "A", "B", "1". */
  label: string;
  /** Accessible name / tooltip. */
  title: string;
  kind: "origin" | "destination" | "stop" | "experience";
}

export interface ExplorerState {
  origin: string;
  destination: ResolvedDestination;
  /** Coordinates from Rhinotrek's verified place list only; null when unknown. */
  originCoords: LatLng | null;
  destinationCoords: LatLng | null;
  section: ExplorerSection;
  setSection: (s: ExplorerSection) => void;
  selectedMarkerId: string | null;
  setSelectedMarkerId: (id: string | null) => void;
  /** Experience research for this journey's destination (any Northeast destination). */
  research: ExperienceResearch;
  /** Trip preferences + the generated trip, shared by every section. */
  trip: TripGenerator;
  generateTrip: (req: TripRequest) => void;
  dossierOpen: boolean;
  openDossier: () => void;
  closeDossier: () => void;
  /** Mobile only: which pane is visible. */
  mobileView: "list" | "map";
  setMobileView: (v: "list" | "map") => void;
}

const Ctx = createContext<ExplorerState | null>(null);

export function useExplorer(): ExplorerState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useExplorer must be used inside <ExplorerProvider>");
  return v;
}

/** Updates the /explore query string through the History API (Next.js keeps useSearchParams in sync). */
export function updateExplorerUrl(mutate: (p: URLSearchParams) => void, mode: "push" | "replace" = "push") {
  const p = new URLSearchParams(window.location.search);
  mutate(p);
  const url = `${window.location.pathname}?${p.toString()}`;
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

/**
 * One provider per journey: the parent keys it on origin + destination, so a
 * new search remounts it and discards every result (and aborts any request)
 * that belonged to the previous journey.
 */
export function ExplorerProvider({
  origin, destination, initialRequest, children,
}: {
  origin: string;
  destination: ResolvedDestination;
  initialRequest: TripRequest;
  children: ReactNode;
}) {
  const params = useSearchParams();
  const section = parseSection(params.get("section"));
  const trip = useTripGenerator(initialRequest);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const research = useExperienceResearch(destination.name, destination.state);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const pushedDossier = useRef(false);

  const dossierOpen = params.get("view") === "dossier" && (trip.status === "ready" || trip.status === "loading");

  const setSection = useCallback((s: ExplorerSection) => {
    setSelectedMarkerId(null);
    updateExplorerUrl((p) => {
      p.set("section", s);
      p.delete("view");
    });
  }, []);

  const openDossier = useCallback(() => {
    pushedDossier.current = true;
    updateExplorerUrl((p) => { p.set("section", "trips"); p.set("view", "dossier"); });
    window.scrollTo({ top: 0 });
  }, []);

  const closeDossier = useCallback(() => {
    if (pushedDossier.current) {
      pushedDossier.current = false;
      window.history.back();
    } else {
      updateExplorerUrl((p) => p.delete("view"), "replace");
    }
  }, []);

  const { generate } = trip;
  const generateTrip = useCallback((req: TripRequest) => {
    // Keep the chosen preferences in the URL so a refresh or shared link keeps them (no auto-generation).
    updateExplorerUrl((p) => {
      p.set("days", String(req.days));
      p.set("travellers", String(req.travelers));
      p.set("budget", req.budget);
      if (req.startDate) p.set("start", req.startDate);
      else p.delete("start");
    }, "replace");
    void generate(req);
  }, [generate]);

  const value = useMemo<ExplorerState>(() => ({
    origin,
    destination,
    originCoords: resolveCoordsExact(origin),
    destinationCoords: resolveCoordsExact(destination.name),
    section,
    setSection,
    selectedMarkerId,
    setSelectedMarkerId,
    research,
    trip,
    generateTrip,
    dossierOpen,
    openDossier,
    closeDossier,
    mobileView,
    setMobileView,
  }), [origin, destination, section, setSection, selectedMarkerId, research, trip, generateTrip, dossierOpen, openDossier, closeDossier, mobileView]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
