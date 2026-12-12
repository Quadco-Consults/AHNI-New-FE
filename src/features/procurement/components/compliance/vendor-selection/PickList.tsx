"use client";

import { useMemo, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

/** A searchable checkbox list for choosing several people or suppliers. */
export default function PickList({
  options,
  value,
  onChange,
  disabled,
  placeholder = "Search",
  height = "h-56",
}: {
  options: { value: string; label: string; hint?: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  disabled?: boolean;
  placeholder?: string;
  height?: string;
}) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const found = s ? options.filter((o) => `${o.label} ${o.hint || ""}`.toLowerCase().includes(s)) : options;
    // the people already chosen come first, so you can see who is on the list
    return [...found.filter((o) => value.includes(o.value)), ...found.filter((o) => !value.includes(o.value))];
  }, [q, options, value]);
  const toggle = (v: string, on: boolean) => onChange(on ? Array.from(new Set([...value, v])) : value.filter((x) => x !== v));
  return (
    <div className="rounded-md border border-gray-200">
      <div className="border-b border-gray-100 p-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="h-9" />
      </div>
      <div className={`${height} overflow-y-auto p-2`}>
        {shown.length === 0 ? (
          <p className="p-2 text-sm text-gray-500">Nothing found.</p>
        ) : (
          shown.map((o) => (
            <label key={o.value} className="flex cursor-pointer items-start gap-2 rounded px-2 py-1.5 text-sm hover:bg-gray-50">
              <Checkbox
                checked={value.includes(o.value)}
                disabled={disabled}
                onCheckedChange={(c) => toggle(o.value, !!c)}
                className="mt-0.5"
              />
              <span>
                <span className="text-gray-900">{o.label}</span>
                {o.hint && <span className="block text-xs text-gray-500">{o.hint}</span>}
              </span>
            </label>
          ))
        )}
      </div>
      <div className="border-t border-gray-100 px-3 py-1.5 text-xs text-gray-500">{value.length} selected</div>
    </div>
  );
}
