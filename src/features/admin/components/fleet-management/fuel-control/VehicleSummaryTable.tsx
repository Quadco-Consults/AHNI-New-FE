"use client";

/** Per-vehicle fuel use: fill-ups, litres, value, km driven, km per litre and the flags raised. */
import { useState } from "react";
import { money, qty } from "@/components/workflow/RecordUi";
import type { VehicleSummary } from "@/features/admin/controllers/fuelControlController";

const th = "whitespace-nowrap px-4 py-3";
const td = "px-4 py-3 align-top";
const tdNum = "px-4 py-3 text-right align-top tabular-nums";

export function summaryTotals(rows: VehicleSummary[]) {
  const litres = rows.reduce((s, r) => s + Number(r.litres || 0), 0);
  const value = rows.reduce((s, r) => s + Number(r.value || 0), 0);
  const km = rows.reduce((s, r) => s + Number(r.km || 0), 0);
  const fills = rows.reduce((s, r) => s + Number(r.fill_ups || 0), 0);
  const flags = rows.reduce((s, r) => s + (r.flags?.length || 0), 0);
  // km per litre uses the litres behind the km driven (each vehicle's first fill-up fuels the km after it)
  const litresForKm = rows.reduce((s, r) => s + Number((r as any).litres_after_first ?? r.litres ?? 0), 0);
  return { litres, value, km, fills, flags, kmPerLitre: litresForKm && km ? km / litresForKm : null };
}

export default function VehicleSummaryTable({ rows, empty = "No fill-ups in this period." }: { rows: VehicleSummary[]; empty?: string }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  if (!rows.length) return <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">{empty}</p>;
  const t = summaryTotals(rows);
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
          <tr>
            <th className={th}>Vehicle</th>
            <th className={th}>Plate</th>
            <th className={`${th} text-right`}>Fill-ups</th>
            <th className={`${th} text-right`}>Litres</th>
            <th className={`${th} text-right`}>Value (NGN)</th>
            <th className={`${th} text-right`}>Km driven</th>
            <th className={`${th} text-right`}>Km per litre</th>
            <th className={th}>Flags</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const key = `${r.vehicle}-${i}`;
            const low = r.km_per_litre !== null && Number(r.km_per_litre) < 4;
            return (
              <tr key={key} className="border-t border-gray-100">
                <td className={`${td} font-medium text-gray-900`}>{r.vehicle}</td>
                <td className={td}>{r.plate_number || "-"}</td>
                <td className={tdNum}>{r.fill_ups}</td>
                <td className={tdNum}>{qty(r.litres)}</td>
                <td className={tdNum}>{money(r.value)}</td>
                <td className={tdNum}>{qty(r.km)}</td>
                <td className={`${tdNum} ${low ? "font-semibold text-red-700" : ""}`}>{r.km_per_litre ?? "-"}</td>
                <td className={td}>
                  {r.flags?.length ? (
                    <div>
                      <button type="button" className="text-left text-amber-800 underline" onClick={() => setOpen((o) => ({ ...o, [key]: !o[key] }))}>
                        {r.flags.length} flag{r.flags.length === 1 ? "" : "s"}
                      </button>
                      {open[key] && (
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-gray-700">
                          {r.flags.map((f, j) => (
                            <li key={j}>{f}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <span className="text-gray-400">None</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="border-t-2 border-gray-200 bg-gray-50 font-semibold">
          <tr>
            <td className={td} colSpan={2}>
              {rows.length} vehicle{rows.length === 1 ? "" : "s"}
            </td>
            <td className={tdNum}>{t.fills}</td>
            <td className={tdNum}>{qty(t.litres)}</td>
            <td className={tdNum}>{money(t.value)}</td>
            <td className={tdNum}>{qty(t.km)}</td>
            <td className={tdNum}>{t.kmPerLitre ? t.kmPerLitre.toFixed(1) : "-"}</td>
            <td className={td}>{t.flags || "None"}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
