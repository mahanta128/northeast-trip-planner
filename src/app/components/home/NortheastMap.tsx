import { NE_MAP_VIEWBOX, NE_STATE_PATHS, NE_BORDERS_PATH, NE_RIVER_PATHS } from "./northeastMapData";

/**
 * Decorative hero illustration of the eight Northeast states.
 *
 * Boundaries and rivers come from licensed data (see northeastMapData.ts);
 * the mountains and trees are decorative glyphs placed inside states for
 * texture only — they don't mark specific places. This is intentionally
 * separate from the future interactive Route Explorer map.
 */

// Subtle tonal variation between neighbouring states.
const STATE_FILL: Record<string, string> = {
  "arunachal-pradesh": "#CFE1C5",
  assam: "#C5DAB9",
  meghalaya: "#D3E4CA",
  nagaland: "#CBDEC0",
  manipur: "#D1E3C8",
  mizoram: "#C8DCBC",
  tripura: "#D0E2C6",
  sikkim: "#CADDBF",
};

function Mountain({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-26 0 L-9 -20 Q-7 -22 -5 -20 L6 -7 L13 -14 Q15 -16 17 -14 L30 0 Z" fill="#9DBE8E" />
      <path d="M-9 -20 Q-7 -22 -5 -20 L1 -13 L-4 -11 L-7 -14 L-11 -10 Z" fill="#EEF4EA" opacity="0.8" />
    </g>
  );
}

function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-1.2" y="-4" width="2.4" height="6" rx="1" fill="#6B8F5C" />
      <path d="M0 -24 L7 -12 L4 -12 L9 -4 L-9 -4 L-4 -12 L-7 -12 Z" fill="#7FA56E" />
    </g>
  );
}

function RoundTree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-1.2" y="-6" width="2.4" height="8" rx="1" fill="#6B8F5C" />
      <ellipse cx="0" cy="-13" rx="6.5" ry="8.5" fill="#86AB74" />
    </g>
  );
}

export default function NortheastMap({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox={NE_MAP_VIEWBOX}
      className={className}
      role="img"
      aria-label="Illustrated map of the eight Northeast Indian states: Arunachal Pradesh, Assam, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim and Tripura"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g>
        {NE_STATE_PATHS.map((s) => (
          <path key={s.id} d={s.d} fill={STATE_FILL[s.id] ?? "#CDE0C3"} />
        ))}
      </g>
      <path d={NE_BORDERS_PATH} fill="none" stroke="#FFFFFF" strokeWidth={1.6} strokeLinejoin="round" opacity={0.95} />
      <g fill="none" stroke="#9CC3CC" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" opacity={0.85}>
        {NE_RIVER_PATHS.map((r) => (
          <path key={r.id} d={r.d} />
        ))}
      </g>

      {/* Decorative terrain — texture only, not place markers */}
      <g aria-hidden="true">
        <Mountain x={462} y={70} s={1.1} />
        <Mountain x={372} y={128} s={0.85} />
        <Pine x={330} y={150} s={0.9} />
        <Pine x={342} y={154} s={0.7} />
        <Mountain x={31} y={135} s={0.5} />
        <Pine x={196} y={287} s={0.85} />
        <Pine x={208} y={291} s={0.65} />
        <RoundTree x={322} y={242} s={0.9} />
        <Mountain x={414} y={256} s={0.7} />
        <RoundTree x={376} y={344} s={0.85} />
        <Pine x={306} y={452} s={0.85} />
        <Pine x={317} y={456} s={0.65} />
        <RoundTree x={232} y={418} s={0.7} />
      </g>
    </svg>
  );
}
