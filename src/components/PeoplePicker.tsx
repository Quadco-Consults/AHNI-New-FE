"use client";

import React, { useMemo, useState } from "react";
import { Search, X, Check } from "lucide-react";

export type PickerPerson = {
  id: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  position?: any;
  department?: any;
  location?: any;
  designation?: any;
};

const nameOf = (p: PickerPerson) =>
  `${p.first_name || ""} ${p.last_name || ""}`.trim() || p.email || "Staff member";
const textOf = (v: any) => (v && typeof v === "object" ? v.name : v) || "";

interface PeoplePickerProps {
  people: PickerPerson[];
  value: string[];
  onChange: (ids: string[]) => void;
  loading?: boolean;
  /** shown when nobody is chosen, e.g. "Choose at least one reviewer" */
  emptyHint?: string;
  maxHeight?: string;
}

/** Choose staff for an approval step: search by name, position, department or office; ticked people
 *  show as removable tags above the list. Replaces long unsorted tick lists with no search. */
export default function PeoplePicker({
  people, value, onChange, loading, emptyHint = "Nobody chosen yet", maxHeight = "max-h-56",
}: PeoplePickerProps) {
  const [query, setQuery] = useState("");
  const chosen = useMemo(() => new Set(value || []), [value]);
  const byId = useMemo(() => new Map((people || []).map((p) => [String(p.id), p])), [people]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...(people || [])].sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
    if (!q) return list;
    return list.filter((p) =>
      [nameOf(p), p.email, textOf(p.position), textOf(p.designation), textOf(p.department), textOf(p.location)]
        .some((t) => String(t || "").toLowerCase().includes(q)));
  }, [people, query]);

  const toggle = (id: string) => {
    const next = new Set(chosen);
    next.has(id) ? next.delete(id) : next.add(id);
    onChange(Array.from(next));
  };

  return (
    <div className="rounded-md border border-input bg-background">
      <div className="flex min-h-[40px] flex-wrap items-center gap-1.5 border-b px-2.5 py-2">
        {chosen.size === 0 && <span className="text-xs text-amber-700">{emptyHint}</span>}
        {Array.from(chosen).map((id) => (
          <span key={id} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            {byId.get(id) ? nameOf(byId.get(id)!) : "Staff member"}
            <button type="button" onClick={() => toggle(id)} className="hover:text-red-700" aria-label="Remove">
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="relative border-b">
        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, position or department..."
          className="w-full bg-transparent py-2 pl-8 pr-2 text-sm outline-none"
        />
      </div>
      <div className={`${maxHeight} overflow-y-auto`}>
        {loading && <p className="px-3 py-3 text-sm text-muted-foreground">Loading staff...</p>}
        {!loading && shown.length === 0 && <p className="px-3 py-3 text-sm text-muted-foreground">Nobody matches your search.</p>}
        {shown.map((p) => {
          const id = String(p.id);
          const on = chosen.has(id);
          const sub = [textOf(p.position) || textOf(p.designation), textOf(p.department), textOf(p.location)]
            .filter(Boolean).join(" · ");
          return (
            <button
              type="button"
              key={id}
              onClick={() => toggle(id)}
              className={`flex w-full items-start gap-2.5 px-2.5 py-1.5 text-left text-sm hover:bg-gray-50 ${on ? "bg-primary/5" : ""}`}
            >
              <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${on ? "border-primary bg-primary text-white" : "border-gray-300"}`}>
                {on && <Check className="h-3 w-3" />}
              </span>
              <span className="min-w-0">
                <span className="block font-medium text-gray-900">{nameOf(p)}</span>
                {sub && <span className="block truncate text-xs text-muted-foreground">{sub}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
