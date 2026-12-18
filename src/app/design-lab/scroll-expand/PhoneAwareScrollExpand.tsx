"use client";

import { useSyncExternalStore } from "react";
import ScrollExpand from "../../components/react-bits/ScrollExpand";
import type { ScrollExpandProps } from "../../components/react-bits/ScrollExpand";

const PHONE = "(max-width: 640px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** ScrollExpand whose starting card is wider on phones (the default 42% is a thin strip there). */
export default function PhoneAwareScrollExpand(props: ScrollExpandProps) {
  const phone = useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches, () => false);
  return <ScrollExpand {...(phone ? { startWidth: 78, startHeight: 52 } : {})} {...props} />;
}
