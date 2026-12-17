"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Polyline, Marker, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Maximize2, Minus, Plus } from "lucide-react";
import { CARTO_ATTRIBUTION, CARTO_POSITRON_URL } from "../../../lib/basemap";
import type { LatLng, MapMarker } from "../ExplorerContext";
import type { MapLine } from "../ExplorerMap";
import styles from "./spatial.module.css";

/** Rough Northeast India extent, used only to frame the map — never as a place's location. */
const NE_REGION: [LatLng, LatLng] = [[21.9, 88.0], [29.5, 97.4]];
/** Same provider and key as the live Explorer (CARTO), Voyager style: natural greens, water and relief shading. */
const CARTO_VOYAGER_URL = CARTO_POSITRON_URL.replace("/light_all/", "/rastertiles/voyager/");

const BRAND = "#1F4A33";
const INK = "#202124";

function markerIcon(m: MapMarker, selected: boolean): L.DivIcon {
  const size = selected ? 40 : m.kind === "experience" ? 28 : 32;
  const filled = selected || m.kind === "destination" || m.kind === "stop";
  const bg = filled ? BRAND : "#FFFFFF";
  const fg = filled ? "#FFFFFF" : INK;
  const ring = selected
    ? `0 0 0 4px rgba(255,255,255,0.9), 0 0 0 6px ${BRAND}, 0 10px 22px rgba(20,48,32,0.4)`
    : "0 0 0 3px rgba(255,255,255,0.85), 0 6px 14px rgba(20,48,32,0.28)";
  const label = m.label.replace(/[<>&"]/g, "");
  return L.divIcon({
    html: `<div style="width:${size}px;height:${size}px;background:${bg};color:${fg};border-radius:50%;display:flex;align-items:center;justify-content:center;font:700 ${selected ? 13.5 : 12}px/1 var(--font-geist-sans),system-ui,sans-serif;box-shadow:${ring};transition:transform 300ms cubic-bezier(0.23,1,0.32,1)">${label}</div>`,
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/** Same framing rules as ExplorerMap; also hands its fit function to the floating "Fit journey" control. */
function ViewController({ markers, line, includeRegion, selected, fitOutRef }: {
  markers: MapMarker[]; line?: MapLine; includeRegion: boolean; selected: MapMarker | null; fitOutRef: React.RefObject<(() => void) | null>;
}) {
  const map = useMap();
  const key = markers.map((m) => `${m.id}:${m.coords.join(",")}`).join("|") + (includeRegion ? "|region" : "");
  const fitRef = useRef<(animate: boolean) => void>(() => {});

  useEffect(() => {
    fitRef.current = (animate) => {
      const pts: L.LatLngExpression[] = [...markers.map((m) => m.coords), ...(line?.coords ?? [])];
      if (includeRegion || pts.length === 0) pts.push(...NE_REGION);
      if (pts.length === 1) map.setView(pts[0]!, 9, { animate });
      else map.fitBounds(L.latLngBounds(pts), { padding: [64, 64], maxZoom: 10, animate });
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    fitOutRef.current = () => fitRef.current(!reduce);
  });

  // Not animated: Leaflet drops a fit requested while a zoom animation is still running.
  useEffect(() => {
    if (map.getContainer().clientWidth > 0) fitRef.current(false);
  }, [map, key]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (selected) map.panTo(selected.coords, { animate: !reduce, duration: 0.6 });
  }, [map, selected]);

  useEffect(() => {
    const el = map.getContainer();
    let lastWidth = el.clientWidth;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      map.invalidateSize({ pan: false });
      if (lastWidth === 0 && w > 0) fitRef.current(false);
      lastWidth = w;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);

  return null;
}

export default function SpatialMap({ markers, line, includeRegion = false, selectedId, onSelect }: {
  markers: MapMarker[]; line?: MapLine; includeRegion?: boolean; selectedId: string | null; onSelect: (id: string) => void;
}) {
  const [map, setMap] = useState<L.Map | null>(null);
  const [tileError, setTileError] = useState(false);
  const errorCount = useRef(0);
  const fit = useRef<(() => void) | null>(null);
  const selected = useMemo(() => markers.find((m) => m.id === selectedId) ?? null, [markers, selectedId]);

  return (
    <div className={`relative h-full w-full ${styles.map} ${styles.mapFade}`}>
      <MapContainer ref={setMap} center={[26.2, 92.9]} zoom={6} scrollWheelZoom zoomControl={false} style={{ height: "100%", width: "100%" }} attributionControl>
        <TileLayer
          url={CARTO_VOYAGER_URL}
          attribution={CARTO_ATTRIBUTION}
          maxZoom={19}
          subdomains="abcd"
          eventHandlers={{ tileerror: () => { errorCount.current += 1; if (errorCount.current >= 4) setTileError(true); } }}
        />
        <ViewController markers={markers} line={line} includeRegion={includeRegion} selected={selected} fitOutRef={fit} />

        {line && line.coords.length > 1 && (
          <>
            {/* A soft white casing under the dashed line keeps it legible on any terrain. */}
            <Polyline positions={line.coords} pathOptions={{ color: "#FFFFFF", weight: 6, opacity: 0.75, lineCap: "round" }} interactive={false} />
            <Polyline positions={line.coords} pathOptions={{ color: BRAND, weight: 2.5, opacity: 0.9, dashArray: "6 8", lineCap: "round" }} />
          </>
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
            <Tooltip direction="top" offset={[0, -16]}>{m.title}</Tooltip>
          </Marker>
        ))}
      </MapContainer>

      {/* Legend: what the line on the map is (and is not). */}
      {(line || tileError) && (
        <div className="pointer-events-none absolute left-4 top-4 z-[500] flex max-w-[calc(100%-6rem)] flex-col gap-2">
          {line && (
            <p className={`w-fit rounded-full px-3.5 py-2 text-[12.5px] text-ink ${styles.mapGlass}`}>
              <span aria-hidden="true" className="mr-2 inline-block w-5 border-t-2 border-dashed border-[#1F4A33] align-middle" />
              {line.label}
            </p>
          )}
          {tileError && (
            <p role="status" className={`w-fit rounded-full px-3.5 py-2 text-[12.5px] text-[#A13B2B] ${styles.mapGlass}`}>
              Some map tiles didn&apos;t load. Check your connection.
            </p>
          )}
        </div>
      )}

      {/* Floating controls. */}
      {map && (
        <div className="absolute right-4 top-4 z-[500] flex flex-col gap-2">
          <div role="group" aria-label="Zoom" className={`flex flex-col overflow-hidden rounded-2xl ${styles.mapGlass}`}>
            <button type="button" aria-label="Zoom in" className={styles.mapButton} onClick={() => map.zoomIn()}>
              <Plus size={18} strokeWidth={2} aria-hidden="true" />
            </button>
            <span aria-hidden="true" className="mx-2.5 h-px bg-line" />
            <button type="button" aria-label="Zoom out" className={styles.mapButton} onClick={() => map.zoomOut()}>
              <Minus size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
          <button type="button" aria-label="Fit the journey in view" title="Fit the journey in view" className={`rounded-2xl ${styles.mapGlass} ${styles.mapButton}`} onClick={() => fit.current?.()}>
            <Maximize2 size={17} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
