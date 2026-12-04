"use client";

/** Fuel report: per vehicle, the fill-ups, litres, value, km driven, km per litre and flags for a period. */
import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, PageHeader, inputClass, today } from "@/components/workflow/RecordUi";
import { useLocationOptions } from "@/features/admin/controllers/storesPolicyController";
import { VehicleSummary, useFuelReport } from "@/features/admin/controllers/fuelControlController";
import VehicleSummaryTable from "./VehicleSummaryTable";
import FuelNav from "./FuelNav";

const firstOfMonth = () => `${today().slice(0, 8)}01`;

function toCsv(rows: VehicleSummary[]) {
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ["Vehicle", "Plate", "Fill-ups", "Litres", "Value (NGN)", "First odometer", "Last odometer", "Km driven", "Km per litre", "Flags"];
  const lines = rows.map((r) =>
    [r.vehicle, r.plate_number, r.fill_ups, r.litres, r.value, r.first_odometer, r.last_odometer, r.km, r.km_per_litre, (r.flags || []).join("; ")].map(esc).join(",")
  );
  return [head.join(","), ...lines].join("\n");
}

export default function FuelReport() {
  const [dateFrom, setDateFrom] = useState(firstOfMonth());
  const [dateTo, setDateTo] = useState(today());
  const [location, setLocation] = useState("");
  const { data: locations } = useLocationOptions();
  const badRange = !!dateFrom && !!dateTo && dateFrom > dateTo;
  const { data, isLoading, error } = useFuelReport({ date_from: dateFrom, date_to: dateTo, location }, !badRange);
  const rows = badRange ? [] : data || [];

  const exportCsv = () => {
    const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fuel-report-${dateFrom || "start"}-to-${dateTo || "today"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FuelNav />
      <PageHeader
        title="Fuel report"
        subtitle="Fill-ups per vehicle (rejected ones left out), with the distance driven between the first and last odometer readings and km per litre. Flags are the checks raised on each fill-up."
        actions={
          <Button variant="outline" className="gap-2" onClick={exportCsv} disabled={!rows.length} title={rows.length ? undefined : "Nothing to export for this period."}>
            <Download size={16} /> Export CSV
          </Button>
        }
      />
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-44">
          <Field label="From">
            <input type="date" className={inputClass} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </Field>
        </div>
        <div className="w-44">
          <Field label="To">
            <input type="date" className={inputClass} value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </Field>
        </div>
        <div className="w-64">
          <Field label="Office">
            <select className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)}>
              <option value="">All offices</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>
      {badRange ? (
        <p className="text-sm text-red-700">The start date is after the end date.</p>
      ) : isLoading ? (
        <p className="text-sm text-gray-500">Loading...</p>
      ) : error ? (
        <p className="text-sm text-red-700">{(error as Error).message}</p>
      ) : (
        <VehicleSummaryTable rows={rows} />
      )}
    </div>
  );
}
