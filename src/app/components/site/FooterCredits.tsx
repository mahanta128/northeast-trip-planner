"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { Photo } from "../home/photos";

const LINK = "underline underline-offset-2 hover:text-ink";

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className={LINK} rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  );
}

/** Footer © line with a "Credits" toggle that reveals photo and map attributions. */
export default function FooterCredits({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div>
      <p>
        © Rhinotrek · Northeast India ·{" "}
        <Link href="/privacy" className={LINK}>Privacy</Link> ·{" "}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="relative inline-flex items-center gap-0.5 underline underline-offset-2 hover:text-ink after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Credits
          <ChevronDown size={13} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </p>

      <div id={panelId} hidden={!open} className="mt-3">
        <ul className="space-y-1.5">
          {photos.map((p) => (
            <li key={p.src}>
              Photo: <Ext href={p.sourceUrl}>{p.place.split(" · ")[0]}</Ext> by {p.author} (
              <Ext href={p.licenseUrl}>{p.license}</Ext>)
            </li>
          ))}
          <li>
            Map boundaries: <Ext href="https://github.com/datameet/maps">DataMeet India community</Ext> (
            <Ext href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Ext>)
          </li>
          <li>
            Rivers: <Ext href="https://www.naturalearthdata.com/">Natural Earth</Ext> (public domain)
          </li>
        </ul>
      </div>
    </div>
  );
}
