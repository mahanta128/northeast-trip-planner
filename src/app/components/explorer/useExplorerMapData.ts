"use client";

import { useMemo } from "react";
import { resolveCoords } from "@/app/lib/geo";
import type { ExplorerState, MapMarker } from "./ExplorerContext";
import type { MapLine } from "./ExplorerMap";

export interface ExplorerMapData {
  markers: MapMarker[];
  line?: MapLine;
  includeRegion: boolean;
  /** Maps a selectable id (e.g. "day-3") to the marker that represents it on the map. */
  aliases: Record<string, string>;
}

/**
 * What the single Explorer map shows for the active section. Coordinates come
 * only from Rhinotrek's verified place list (or, for itinerary stops, the same
 * lookup the Journey Map uses). Lines are always labelled as schematic.
 */
export function useExplorerMapData(ex: ExplorerState): ExplorerMapData {
  const { origin, destination, originCoords, destinationCoords, section, trip, research } = ex;

  return useMemo(() => {
    const destMarker: MapMarker | null = destinationCoords
      ? { id: "destination", coords: destinationCoords, label: "B", title: `Destination: ${destination.name}`, kind: "destination" }
      : null;

    if (section === "trips" && trip.status === "ready" && trip.plan) {
      const markers: MapMarker[] = [];
      const aliases: Record<string, string> = {};
      const byCoords = new Map<string, string>();
      for (const d of trip.plan.itinerary) {
        const name = d.location.split(",")[0]!.trim();
        const c = resolveCoords(name);
        if (!c) continue;
        const k = c.join(",");
        const existing = byCoords.get(k);
        if (existing) { aliases[`day-${d.day}`] = existing; continue; }
        const id = `day-${d.day}`;
        byCoords.set(k, id);
        aliases[id] = id;
        markers.push({ id, coords: c, label: String(d.day), title: `Day ${d.day}: ${name}`, kind: "stop" });
      }
      return {
        markers,
        line: markers.length > 1 ? { coords: markers.map((m) => m.coords), label: "Stops in day order — not road routes" } : undefined,
        includeRegion: markers.length === 0,
        aliases,
      };
    }

    if (section === "experiences") {
      const exps = research.status === "ready" ? research.result?.experiences ?? [] : [];
      const markers: MapMarker[] = [];
      const aliases: Record<string, string> = {};
      const byCoords = new Map<string, string>();
      exps.forEach((e, i) => {
        if (!e.coordinates) return;
        const k = `${e.coordinates.lat},${e.coordinates.lng}`;
        const existing = byCoords.get(k);
        if (existing) { aliases[e.id] = existing; return; }
        byCoords.set(k, e.id);
        aliases[e.id] = e.id;
        markers.push({
          id: e.id,
          coords: [e.coordinates.lat, e.coordinates.lng],
          label: e.coordinates.approximate ? "≈" : String(i + 1),
          title: e.coordinates.approximate ? `Near ${e.destination} (town position, approximate)` : e.name,
          kind: "experience",
        });
      });
      if (markers.length === 0 && destMarker) markers.push(destMarker);
      return { markers, includeRegion: markers.length === 0, aliases };
    }

    const markers: MapMarker[] = [];
    if (originCoords) markers.push({ id: "origin", coords: originCoords, label: "A", title: `Start: ${origin}`, kind: "origin" });
    if (destMarker) markers.push(destMarker);
    return {
      markers,
      line: originCoords && destinationCoords
        ? { coords: [originCoords, destinationCoords], label: "Schematic connection — not a travel route" }
        : undefined,
      includeRegion: !destinationCoords,
      aliases: {},
    };
  }, [origin, destination, originCoords, destinationCoords, section, trip.status, trip.plan, research.status, research.result]);
}
