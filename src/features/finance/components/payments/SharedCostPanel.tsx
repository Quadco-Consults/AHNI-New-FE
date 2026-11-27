"use client";

/**
 * Mark a payment voucher as a shared facility cost (security, rent, utilities... at a shared
 * location). Such costs are held in the facility's service centre and split at month end: co-tenants
 * invoiced their share, AHNi's share charged to projects by level of effort. Locked once closed.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";

const list = (r: any) => r?.data?.data?.results || r?.data?.results || r?.data?.data || r?.data || [];

export default function SharedCostPanel({ pv }: { pv: any }) {
  const queryClient = useQueryClient();
  const [facilities, setFacilities] = useState<any[]>([]);
  const [types, setTypes] = useState<{ value: string; label: string }[]>([]);
  const [facility, setFacility] = useState<string>(pv?.shared_facility ? String(pv.shared_facility) : "");
  const [ctype, setCtype] = useState<string>(pv?.facility_cost_type || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    AxiosWithToken.get("finance/shared-facilities/").then((r) => setFacilities(list(r))).catch(() => setFacilities([]));
    AxiosWithToken.get("finance/shared-facilities/cost-types/").then((r) => setTypes(list(r))).catch(() => setTypes([]));
  }, []);
  useEffect(() => {
    setFacility(pv?.shared_facility ? String(pv.shared_facility) : "");
    setCtype(pv?.facility_cost_type || "");
  }, [pv?.shared_facility, pv?.facility_cost_type]);

  if (!pv || facilities.length === 0) return null;
  const closed = !!pv.shared_cost_close;
  const locked = closed || pv.status === "CANCELLED";
  const changed = facility !== (pv.shared_facility ? String(pv.shared_facility) : "") || ctype !== (pv.facility_cost_type || "");

  const save = async () => {
    if (facility && !ctype) return toast.error("Choose the cost type.");
    setSaving(true);
    try {
      await AxiosWithToken.patch(`finance/payment-vouchers/${pv.id}/`, {
        shared_facility: facility || null,
        facility_cost_type: facility ? ctype : "",
      });
      toast.success(facility ? "Marked as a shared facility cost." : "No longer a shared facility cost.");
      queryClient.invalidateQueries();
    } catch (e: any) {
      const d = e?.response?.data;
      toast.error(d?.message || d?.facility_cost_type?.[0] || "The voucher could not be updated.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="no-print mx-auto flex max-w-5xl flex-wrap items-center gap-2 rounded-md border bg-gray-50 p-3 text-sm">
      <span className="font-medium">Shared facility cost:</span>
      <select className="h-9 rounded-md border px-2" value={facility} disabled={locked}
              onChange={(e) => { setFacility(e.target.value); if (!e.target.value) setCtype(""); }}>
        <option value="">Not shared (charged to its project)</option>
        {facilities.map((f: any) => <option key={f.id} value={String(f.id)}>{f.name}</option>)}
      </select>
      {facility && (
        <select className="h-9 rounded-md border px-2" value={ctype} disabled={locked} onChange={(e) => setCtype(e.target.value)}>
          <option value="">Cost type</option>
          {types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      )}
      {!locked && changed && (
        <Button type="button" size="sm" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
      )}
      {closed && <span className="text-gray-600">Split at month end (locked).</span>}
      {!closed && facility && !changed && (
        <span className="text-gray-600">Held in the service centre until the month-end close.</span>
      )}
    </div>
  );
}
