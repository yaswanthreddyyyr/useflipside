"use client";

import { useMemo, useState } from "react";
import { findPlace, PLACES } from "@/lib/places";

// Type-to-search picker over the preset places.
export function PlacePicker({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (id: string) => void;
  placeholder: string;
}) {
  const selected = findPlace(value);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(!selected);
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? PLACES.filter((p) => `${p.label} ${p.metro}`.toLowerCase().includes(q))
      : PLACES;
    return list.slice(0, 7);
  }, [query]);

  const choose = (id: string) => {
    onChange(id);
    setQuery("");
    setEditing(false);
  };

  if (selected && !editing) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-forest bg-paper px-4 py-3.5">
        <div>
          <div className="font-medium">{selected.label}</div>
          <div className="text-xs text-muted">{selected.metro}</div>
        </div>
        <button type="button" onClick={() => setEditing(true)} className="text-sm text-forest underline-offset-2 hover:underline">
          Change
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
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
            if (results[active]) choose(results[active].id);
          }
        }}
        placeholder={placeholder}
        className="input py-3.5 text-base"
        role="combobox"
        aria-expanded
        aria-controls="place-results"
      />
      <ul id="place-results" role="listbox" className="overflow-hidden rounded-xl border border-sand bg-paper">
        {results.length === 0 && (
          <li className="px-4 py-3 text-sm text-muted">
            No match. Try a city or school name, or pick the closest nearby area.
          </li>
        )}
        {results.map((p, i) => (
          <li key={p.id} role="option" aria-selected={i === active}>
            <button
              type="button"
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(p.id)}
              className={`flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left text-sm ${
                i === active ? "bg-sage/60" : ""
              }`}
            >
              <span>{p.label}</span>
              <span className="shrink-0 text-xs text-muted">{p.metro}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
