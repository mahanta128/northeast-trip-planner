import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

/** Props of the React Bits <Magnet /> (Magnet.jsx). Other props go to the wrapper div. */
export interface MagnetProps extends Omit<HTMLAttributes<HTMLDivElement>, "style"> {
  children?: ReactNode;
  /** How far outside the element (px) the pull starts. */
  padding?: number;
  disabled?: boolean;
  /** Higher = weaker pull (offset is distance / strength). */
  magnetStrength?: number;
  /** Cap on the offset, in px. */
  maxOffset?: number;
  /** Only the nearest magnet on the page moves. */
  exclusive?: boolean;
  axis?: "both" | "x" | "y";
  /** Degrees of 3D tilt toward the pointer. */
  tilt?: number;
  scale?: number;
  spring?: { stiffness?: number; damping?: number; mass?: number };
  onActiveChange?: (active: boolean) => void;
  wrapperClassName?: string;
  innerClassName?: string;
  style?: CSSProperties;
}

declare const Magnet: (props: MagnetProps) => ReactNode;
export default Magnet;
