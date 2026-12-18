import type { CSSProperties, ElementType, ReactNode } from "react";

/** Props of the React Bits <StarBorder /> (StarBorder.jsx). Other props go to the rendered element. */
export interface StarBorderProps {
  /** Element or component to render, e.g. "a" or Next's Link. Default "button". */
  as?: ElementType;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Star head colour and trail colour (any CSS colour). */
  color?: string;
  trailColor?: string;
  /** Seconds per lap. */
  duration?: number;
  thickness?: number;
  radius?: number;
  /** 0–1, as a share of a lap. */
  trailLength?: number;
  /** 1–6 stars. */
  stars?: number;
  /** 0–1. */
  glow?: number;
  sparkle?: boolean;
  direction?: "clockwise" | "counterclockwise";
  hover?: "lap" | "brighten" | "reveal" | "none";
  clickPulse?: boolean;
  theme?: "dark" | "light";
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  [prop: string]: unknown;
}

declare const StarBorder: (props: StarBorderProps) => ReactNode;
export default StarBorder;
