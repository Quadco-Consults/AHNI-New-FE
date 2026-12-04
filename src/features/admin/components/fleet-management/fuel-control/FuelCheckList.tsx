"use client";

/** Fuel checks: monthly and surprise checks on fuel use, with unused coupons counted against the register. */
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminRoutes } from "@/constants/RouterConstants";
import { ListTable, PageHeader, fmtDate, inputClass, td, tdNum } from "@/components/workflow/RecordUi";
import { CHECK_KINDS, fuelChecks } from "@/features/admin/controllers/fuelControlController";
import FuelNav from "./FuelNav";

export default function FuelCheckList() {
  const [kind, setKind] = useState("");
  const { data = [], isLoading, error } = fuelChecks.useList();
  const rows = kind ? data.filter((c) => c.kind === kind) : data;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FuelNav />
      <PageHeader
        title="Fuel checks"
        subtitle="A monthly check, and surprise checks, on fuel use: unused coupons are counted against the register and the per-vehicle picture for the period is saved with the check."
        actions={
          <Link href={AdminRoutes.FUEL_CHECK_CREATE}>
            <Button className="gap-2">
              <Plus size={16} /> New fuel check
            </Button>
          </Link>
        }
      />
      <select className={`${inputClass} !w-56`} value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Kind">
        <option value="">Monthly and surprise</option>
        {CHECK_KINDS.map((k) => (
          <option key={k.value} value={k.value}>
            {k.label}
          </option>
        ))}
      </select>
      {!isLoading && !error && rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">
          {data.length ? "No check of this kind." : "No fuel checks yet. Record the monthly check, or a surprise check, here."}
        </div>
      ) : (
        <ListTable head={["Period", "Kind", "Office", "Checked by", "Vehicles", "Coupons counted", "In the register", "Difference", ""]} isLoading={isLoading} error={error}>
          {rows.map((c) => {
            const vehicles = c.summary?.vehicles || [];
            const flagged = vehicles.filter((v) => v.flags?.length).length;
            return (
              <tr key={c.id} className="border-t border-gray-100">
                <td className={`${td} whitespace-nowrap font-medium text-gray-900`}>
                  {fmtDate(c.period_start)} to {fmtDate(c.period_end)}
                </td>
                <td className={td}>{CHECK_KINDS.find((k) => k.value === c.kind)?.label}</td>
                <td className={td}>{c.location_name || "All offices"}</td>
                <td className={td}>{c.checked_by_name || "-"}</td>
                <td className={tdNum}>
                  {vehicles.length}
                  {flagged ? <span className="ml-1 text-amber-700">({flagged} flagged)</span> : null}
                </td>
                <td className={tdNum}>{c.coupons_counted ?? "-"}</td>
                <td className={tdNum}>{c.coupons_expected ?? "-"}</td>
                <td className={`${tdNum} ${c.coupon_difference ? "font-semibold text-red-700" : ""}`}>
                  {c.coupon_difference === null || c.coupon_difference === undefined ? "-" : c.coupon_difference > 0 ? `+${c.coupon_difference}` : c.coupon_difference}
                </td>
                <td className={`${td} text-right`}>
                  <Link className="text-blue-700 hover:underline" href={AdminRoutes.FUEL_CHECK_DETAIL.replace(":id", c.id)}>
                    Open
                  </Link>
                </td>
              </tr>
            );
          })}
        </ListTable>
      )}
    </div>
  );
}
