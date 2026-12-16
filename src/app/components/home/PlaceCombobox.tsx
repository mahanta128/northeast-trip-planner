"use client";

import { useId, useMemo, useRef, useState } from "react";
import { filterSuggestions, type PlaceSuggestion } from "@/lib/places/northeast";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: PlaceSuggestion[];
  placeholder?: string;
  name: string;
  inputRef?: React.Ref<HTMLInputElement>;
  /** Smaller text for dense toolbars (Explorer top bar). */
  compact?: boolean;
  /** Optional decorative icon shown before the input (home hero). */
  icon?: React.ReactNode;
}

/**
 * Text input with an accessible suggestion list (WAI-ARIA combobox pattern):
 * ↑/↓ move through suggestions, Enter picks one, Escape closes the list.
 * Free text is always allowed — suggestions only help.
 */
export default function PlaceCombobox({ label, value, onChange, suggestions, placeholder, name, inputRef, compact = false, icon }: Props) {
  const id = useId();
  const inputId = `${id}-input`;
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const options = useMemo(() => filterSuggestions(suggestions, value), [suggestions, value]);
  const expanded = open && options.length > 0;

  function choose(opt: PlaceSuggestion) {
    onChange(opt.label);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (options.length ? (i + 1) % options.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (options.length ? (i <= 0 ? options.length - 1 : i - 1) : -1));
    } else if (e.key === "Enter" && expanded && active >= 0) {
      e.preventDefault(); // pick the suggestion instead of submitting the form
      choose(options[active]!);
    } else if (e.key === "Escape" && expanded) {
      e.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <div className="relative min-w-0 flex-1">
      <label htmlFor={inputId} className={`block ${compact ? "text-[11.5px] mb-1" : "text-[13px] mb-1.5"} leading-none text-ink-muted`}>
        {label}
      </label>
      <div className={icon ? "flex items-center gap-2" : undefined}>
      {icon && <span aria-hidden="true" className="shrink-0 text-ink">{icon}</span>}
      <input
        ref={inputRef}
        id={inputId}
        name={name}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          closeTimer.current = setTimeout(() => setOpen(false), 120);
        }}
        onKeyDown={onKeyDown}
        className={`w-full bg-transparent ${compact ? "text-[15px]" : "min-h-11 text-[17px] sm:text-[18px]"} text-ink placeholder:text-ink-muted outline-none`}
      />
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label={`${label} suggestions`}
        hidden={!expanded}
        className="absolute left-0 top-[calc(100%+14px)] z-30 w-[min(320px,85vw)] overflow-hidden rounded-2xl border border-line bg-surface py-1.5 shadow-[0_8px_28px_rgba(32,33,36,0.10)]"
      >
        {options.map((opt, i) => (
          <li
            key={`${opt.label}-${opt.detail ?? ""}`}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(e) => {
              e.preventDefault(); // keep focus in the input
              if (closeTimer.current) clearTimeout(closeTimer.current);
              choose(opt);
            }}
            onMouseEnter={() => setActive(i)}
            className={`flex cursor-pointer items-baseline justify-between gap-3 px-4 py-2.5 text-[15px] ${
              i === active ? "bg-sage text-ink" : "text-ink"
            }`}
          >
            <span className="truncate">{opt.label}</span>
            {opt.detail && <span className="shrink-0 text-[12.5px] text-ink-muted">{opt.detail}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
