import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

/** Props of the React Bits <ScrollExpand /> (ScrollExpand.jsx). */
export interface ScrollExpandProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  src?: string;
  mediaType?: "image" | "video";
  poster?: string;
  alt?: string;
  title?: ReactNode;
  scrollHint?: ReactNode;
  /** Starting frame size, % of the stage. */
  startWidth?: number;
  startHeight?: number;
  /** Corner radius in px, at the start and when fully open. */
  startRadius?: number;
  endRadius?: number;
  /** Media scale at the start; eases to 1 as the frame opens. */
  mediaZoom?: number;
  /** Scroll length of the expansion, and of the hold after it, in stage heights. */
  scrollDistance?: number;
  holdDistance?: number;
  /** Seconds of easing toward the scroll position (0 = none). */
  smoothing?: number;
  /** Darkening behind the overlay copy when fully open (0–1). */
  overlayScrim?: number;
  /** Pin to the page scroll instead of scrolling inside its own box. */
  useWindowScroll?: boolean;
  enabled?: boolean;
  /** Copy shown over the media once the frame has opened. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

declare const ScrollExpand: (props: ScrollExpandProps) => ReactNode;
export default ScrollExpand;
