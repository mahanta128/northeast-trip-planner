"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Polyline, Marker, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CARTO_ATTRIBUTION, CARTO_POSITRON_URL } from "../../lib/basemap";
import type { LatLng, MapMarker } from "./ExplorerContext";

/** Rough Northeast India extent, used only to frame the map — never as a place's location. */
const NE_REGION: [LatLng, LatLng] = [[21.9, 88.0], [29.5, 97.4]];

export interface MapLine {
  coords: LatLng[];
  /** Shown in the map legend, e.g. "Schematic connection — not a road route". */
  label: string;
}

interface Props {
  markers: MapMarker[];
  line?: MapLine;
  /** Include the Northeast region in the view (e.g. when the destination has no known coordinates). */
  includeRegion?: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const BRAND = "#245438";
const INK = "#202124";

function markerIcon(m: MapMarker, selected: boolean): L.DivIcon {
  const size = selected ? 38 : m.kind === "experience" ? 26 : 30;
  const filled = selected || m.kind === "destination" || m.kind === "stop";
  const bg = filled ? BRAND : "#FFFFFF";
  const fg = filled ? "#FFFFFF" : INK;
  const border = selected ? "#FFFFFF" : filled ? BRAND : INK;
  const ring = selected ? `0 0 0 3px ${BRAND}, 0 4px 14px rgba(36,84,56,0.35)` : "0 1px 6px rgba(32,33,36,0.22)";
  const label = m.label.replace(/[<>&"]/g, "");
  return L.divIcon({
    html: `<div style="width:${size}px;height:${size}px;background:${bg};color:${fg};border:2px solid ${border};border-radius:50%;display:flex;align-items:center;justify-content:center;font:700 ${selected ? 13 : 11.5}px/1 system-ui,-apple-system,sans-serif;box-shadow:${ring}">${label}</div>`,
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/**
 * Fits the view whenever the set of markers changes, and keeps Leaflet sized
 * to its container. A map that was hidden (mobile List view) is re-fitted
 * once it becomes visible, since fitting at zero size gives a wrong view.
 */
function ViewController({ markers, line, includeRegion, selected }: {
  markers: MapMarker[]; line?: MapLine; includeRegion: boolean; selected: MapMarker | null;
}) {
  const map = useMap();
  const key = markers.map((m) => `${m.id}:${m.coords.join(",")}`).join("|") + (includeRegion ? "|region" : "");
  const fitRef = useRef<() => void>(() => {});

  // Latest fit function, refreshed after each render (effects run in order, before the fit below).
  useEffect(() => {
    fitRef.current = () => {
      const pts: L.LatLngExpression[] = [...markers.map((m) => m.coords), ...(line?.coords ?? [])];
      if (includeRegion || pts.length === 0) pts.push(...NE_REGION);
      // Not animated: Leaflet drops a fit requested while a zoom animation is still running.
      if (pts.length === 1) map.setView(pts[0]!, 9, { animate: false });
      else map.fitBounds(L.latLngBounds(pts), { padding: [48, 48], maxZoom: 10, animate: false });
    };
  });

  useEffect(() => {
    if (map.getContainer().clientWidth > 0) fitRef.current();
  }, [map, key]);

  useEffect(() => {
    if (selected) map.panTo(selected.coords, { animate: true });
  }, [map, selected]);

  useEffect(() => {
    const el = map.getContainer();
    let lastWidth = el.clientWidth;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      map.invalidateSize();
      if (lastWidth === 0 && w > 0) fitRef.current();
      lastWidth = w;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);

  return null;
}

export default function ExplorerMap({ markers, line, includeRegion = false, selectedId, onSelect }: Props) {
  const [tileError, setTileError] = useState(false);
  const errorCount = useRef(0);
  const selected = useMemo(() => markers.find((m) => m.id === selectedId) ?? null, [markers, selectedId]);

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={[26.2, 92.9]}
        zoom={6}
        scrollWheelZoom
        style={{ height: "100%", width: "100%" }}
        attributionControl
      >
        <TileLayer
          url={CARTO_POSITRON_URL}
          attribution={CARTO_ATTRIBUTION}
          maxZoom={19}
          subdomains="abcd"
          eventHandlers={{
            tileerror: () => { errorCount.current += 1; if (errorCount.current >= 4) setTileError(true); },
          }}
        />
        <ViewController markers={markers} line={line} includeRegion={includeRegion} selected={selected} />

        {line && line.coords.length > 1 && (
          <Polyline
            positions={line.coords}
            pathOptions={{ color: BRAND, weight: 2, opacity: 0.7, dashArray: "6 7", lineCap: "round" }}
          />
        )}

        {markers.map((m) => (
          <Marker
            key={m.id}
            position={m.coords}
            icon={markerIcon(m, m.id === selectedId)}
            title={m.title}
            alt={m.title}
            keyboard
            zIndexOffset={m.id === selectedId ? 1000 : 0}
            eventHandlers={{
              click: () => onSelect(m.id),
              keypress: (e) => {
                const key = (e.originalEvent as KeyboardEvent).key;
                if (key === "Enter" || key === " ") onSelect(m.id);
              },
            }}
          >
            <Tooltip direction="top" offset={[0, -14]}>{m.title}</Tooltip>
          </Marker>
        ))}
      </MapContainer>

      {(line || tileError) && (
        <div className="pointer-events-none absolute left-[54px] top-[10px] z-[500] flex max-w-[calc(100%-4.5rem)] flex-col gap-1.5">
          {line && (
            <p className="w-fit rounded-full border border-line bg-surface/95 px-3 py-1.5 text-[12px] text-ink-muted shadow-sm">
              <span aria-hidden="true" className="mr-1.5 inline-block w-4 border-t-2 border-dashed border-brand align-middle" />
              {line.label}
            </p>
          )}
          {tileError && (
            <p role="status" className="w-fit rounded-full border border-line bg-surface/95 px-3 py-1.5 text-[12px] text-[#A13B2B]">
              Some map tiles didn&apos;t load. Check your connection.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
