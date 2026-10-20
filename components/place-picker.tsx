"use client";

import { useEffect, useState } from "react";
import { CheckIcon, PinIcon, SearchIcon } from "@/components/icons";
import { PLACES, type Place } from "@/lib/places";

// Type-to-search picker: curated hubs before typing, then every US city, ZIP and college via /api/places.
export function PlacePicker({
  value,
  onChange,
  placeholder,
}: {
  value: Place | null;
  onChange: (place: Place) => void;
  placeholder: string;
}) {
  const selected = value;
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(!selected);
  const [active, setActive] = useState(0);
  const [results, setResults] = useState<Place[]>(PLACES.slice(0, 7));
  const [searched, setSearched] = useState("");

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults(PLACES.slice(0, 7));
      setSearched("");
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        if (!res.ok) return;
        setResults(await res.json());
        setSearched(q);
        setActive(0);
      } catch {
        // Aborted by a newer keystroke, or offline: keep the previous results.
      }
    }, 120);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query]);

  const choose = (place: Place) => {
    onChange(place);
    setQuery("");
    setEditing(false);
  };

  if (selected && !editing) {
    return (
      <div className="flex animate-fade-in items-center gap-3 rounded-2xl border border-forest bg-sage/30 px-4 py-3.5 shadow-[0_0_0_1px_var(--color-forest)]">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest text-cream">
          <CheckIcon className="h-4 w-4" />
        </span>
        <div className="mr-auto">
          <div className="font-medium">{selected.label}</div>
          <div className="text-xs text-muted">{selected.metro}</div>
        </div>
        <button type="button" onClick={() => setEditing(true)} className="rounded-full px-3 py-1.5 text-sm text-forest transition hover:bg-sage/70">
          Change
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
      <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted" />
      <input
        autoFocus
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter") {
            e.preventDefault();
            if (results[active]) choose(results[active]);
          }
        }}
        placeholder={placeholder}
        className="input py-3.5 pl-11 text-base"
        role="combobox"
        aria-expanded
        aria-controls="place-results"
      />
      </div>
      <ul id="place-results" role="listbox" className="overflow-hidden rounded-2xl border border-sand/80 bg-paper p-1 shadow-soft">
        {results.length === 0 && searched === query.trim() && (
          <li className="px-4 py-3 text-sm text-muted">
            No match. Try a city, ZIP code or college name.
          </li>
        )}
        {results.map((p, i) => (
          <li key={p.id} role="option" aria-selected={i === active}>
            <button
              type="button"
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(p)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                i === active ? "bg-sage/60" : ""
              }`}
            >
              <span className="flex items-center gap-2.5">
                <PinIcon className={`h-4 w-4 ${i === active ? "text-forest" : "text-muted/60"}`} />
                {p.label}
              </span>
              <span className="shrink-0 text-xs text-muted">{p.metro}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
