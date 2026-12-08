"use client";

import React, { useMemo, useState } from "react";
import { Search, X, Check } from "lucide-react";
import { useGetPurchaseRequestById } from "@/features/procurement/controllers/purchaseRequestController";
import { useProcurementThresholds } from "@/features/procurement/controllers/complianceController";

type Vendor = {
  id: string;
  company_name?: string;
  state?: string;
  status?: string;
  type_of_business?: string;
  approved_categories_details?: { name?: string; category?: { name?: string } }[];
};

interface VendorPickerProps {
  vendors: Vendor[];
  value: string[];
  onChange: (ids: string[]) => void;
  loading?: boolean;
  /** single source invites exactly one supplier */
  single?: boolean;
  /** the purchase request, to show how many quotations its band requires (Manual 4.22) */
  purchaseRequestId?: string | null;
  procuringOffice?: string | null;
}

const categoriesOf = (v: Vendor) =>
  (v.approved_categories_details || [])
    .map((c) => c?.name || c?.category?.name)
    .filter(Boolean) as string[];

/** Pick the suppliers invited to a solicitation: search, tick, see who is chosen and how many the
 *  rules require. Replaces a browser multi-select that needed Ctrl/Cmd and lost the selection on a
 *  plain click. */
export default function VendorPicker({
  vendors, value, onChange, loading, single, purchaseRequestId, procuringOffice,
}: VendorPickerProps) {
  const [query, setQuery] = useState("");
  const chosen = useMemo(() => new Set(value || []), [value]);

  const { data: prData } = useGetPurchaseRequestById(purchaseRequestId as string, !!purchaseRequestId);
  const amount = Number((prData as any)?.data?.total_cost || 0);
  const { data: thresholds } = useProcurementThresholds(
    { amount: amount || undefined, location: procuringOffice || undefined },
    !!purchaseRequestId && amount > 0
  );
  const required = single ? 1 : Number((thresholds as any)?.band?.min_quotations || 0);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...(vendors || [])].sort((a, b) =>
      String(a.company_name || "").localeCompare(String(b.company_name || "")));
    if (!q) return list;
    return list.filter((v) =>
      [v.company_name, v.state, v.type_of_business, ...categoriesOf(v)]
        .some((t) => String(t || "").toLowerCase().includes(q)));
  }, [vendors, query]);

  const byId = useMemo(() => new Map((vendors || []).map((v) => [String(v.id), v])), [vendors]);

  const toggle = (id: string) => {
    if (single) return onChange(chosen.has(id) ? [] : [id]);
    const next = new Set(chosen);
    next.has(id) ? next.delete(id) : next.add(id);
    onChange(Array.from(next));
  };

  const count = chosen.size;
  const enough = required ? count >= required : count > 0;

  return (
    <div className="rounded-md border border-input bg-background">
      {/* chosen suppliers + how many the rules require */}
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
        {count === 0 && <span className="text-xs text-muted-foreground">No supplier chosen yet</span>}
        {Array.from(chosen).map((id) => (
          <span key={id} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
            {byId.get(id)?.company_name || "Supplier"}
            <button type="button" onClick={() => toggle(id)} className="hover:text-red-700" aria-label="Remove">
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <span className={`ml-auto text-xs font-medium ${enough ? "text-green-700" : "text-amber-700"}`}>
          {single
            ? (count ? "1 supplier (single source)" : "Choose 1 supplier")
            : required
              ? `${count} of ${required} required${enough ? " ✓" : ""}`
              : `${count} chosen`}
        </span>
      </div>

      <div className="relative border-b">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search suppliers by name, state or category..."
          className="w-full bg-transparent py-2 pl-9 pr-3 text-sm outline-none"
        />
      </div>

      <div className="max-h-56 overflow-y-auto">
        {loading && <p className="px-3 py-3 text-sm text-muted-foreground">Loading suppliers...</p>}
        {!loading && shown.length === 0 && (
          <p className="px-3 py-3 text-sm text-muted-foreground">No supplier matches your search.</p>
        )}
        {shown.map((v) => {
          const id = String(v.id);
          const on = chosen.has(id);
          const cats = categoriesOf(v);
          return (
            <button
              type="button"
              key={id}
              onClick={() => toggle(id)}
              className={`flex w-full items-start gap-3 px-3 py-2 text-left text-sm hover:bg-gray-50 ${on ? "bg-primary/5" : ""}`}
            >
              <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${on ? "border-primary bg-primary text-white" : "border-gray-300"}`}>
                {on && <Check className="h-3 w-3" />}
              </span>
              <span className="min-w-0">
                <span className="block font-medium text-gray-900">{v.company_name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {[v.state, cats.slice(0, 3).join(", "), v.status && String(v.status).toUpperCase() !== "APPROVED" ? String(v.status).toLowerCase() : ""]
                    .filter(Boolean).join(" · ") || " "}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
