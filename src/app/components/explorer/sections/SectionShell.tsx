import type { ReactNode } from "react";

/** Common heading block for an Explorer section. Compact by design — the map is the focus. */
export function SectionHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-5">
      <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-brand">{eyebrow}</p>
      <h1 className="mt-1 text-[1.35rem] font-bold leading-tight tracking-[-0.01em] text-ink">{title}</h1>
      {children && <div className="mt-1.5 text-[14.5px] text-ink-muted">{children}</div>}
    </header>
  );
}

/** Neutral notice for things Rhinotrek can't show yet. Never used to imply data exists. */
export function Notice({ title, children, icon }: { title: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-line bg-workspace px-4 py-3.5">
      {icon && <span className="mt-0.5 shrink-0 text-ink-muted">{icon}</span>}
      <div>
        <p className="text-[14px] font-semibold text-ink">{title}</p>
        <div className="mt-0.5 text-[13.5px] leading-relaxed text-ink-muted">{children}</div>
      </div>
    </div>
  );
}

export function SubHeading({ children, id }: { children: ReactNode; id?: string }) {
  return <h2 id={id} className="mb-2.5 mt-7 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-muted">{children}</h2>;
}
