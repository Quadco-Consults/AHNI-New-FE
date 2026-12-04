"use client";

/** Coupon replenishments: booklets from a filling station, approved by the Director of Finance, then
 * received into the coupon register. */
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminRoutes } from "@/constants/RouterConstants";
import { ListTable, PageHeader, StatusPill, fmtDate, inputClass, money, td, tdNum } from "@/components/workflow/RecordUi";
import { BATCH_STATUS, BATCH_TONES, couponBatches, serialOf } from "@/features/admin/controllers/fuelControlController";
import FuelNav from "./FuelNav";

export default function CouponBatchList() {
  const [status, setStatus] = useState("");
  const { data = [], isLoading, error } = couponBatches.useList({ status });

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FuelNav />
      <PageHeader
        title="Coupon replenishments"
        subtitle="Admin raises a replenishment for a booklet of coupons from a filling station; the Director of Finance approves it; admin receives the coupons into the register, one record per serial."
        actions={
          <Link href={AdminRoutes.FUEL_COUPON_BATCH_CREATE}>
            <Button className="gap-2">
              <Plus size={16} /> New replenishment
            </Button>
          </Link>
        }
      />
      <select className={`${inputClass} !w-72`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
        <option value="">All statuses</option>
        {Object.entries(BATCH_STATUS).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      {!isLoading && !error && data.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">
          {status ? "No replenishment with this status." : "No coupon replenishments yet. Raise one when the coupon stock runs low."}
        </div>
      ) : (
        <ListTable
          head={["Batch no.", "Raised by", "Filling station", "Office", "Serials", "Coupons", "In stock", "Value each", "Status", ""]}
          isLoading={isLoading}
          error={error}
        >
          {data.map((b) => (
            <tr key={b.id} className="border-t border-gray-100">
              <td className={`${td} whitespace-nowrap font-medium text-gray-900`}>{b.batch_number}</td>
              <td className={td}>{b.created_by_name || "-"}</td>
              <td className={td}>{b.vendor_name}</td>
              <td className={td}>{b.location_name}</td>
              <td className={`${td} whitespace-nowrap`}>
                {serialOf(b.serial_prefix, b.serial_from, b.serial_to)} to {serialOf(b.serial_prefix, b.serial_to, b.serial_to)}
              </td>
              <td className={tdNum}>{b.count}</td>
              <td className={tdNum}>{b.status === "RECEIVED" ? b.in_stock : "-"}</td>
              <td className={tdNum}>{b.coupon_value ? money(b.coupon_value) : "-"}</td>
              <td className={td}>
                <StatusPill status={b.status} label={BATCH_STATUS[b.status]} tones={BATCH_TONES} />
                {b.received_at && <p className="mt-1 text-xs text-gray-500">{fmtDate(b.received_at)}</p>}
              </td>
              <td className={`${td} text-right`}>
                <Link className="text-blue-700 hover:underline" href={AdminRoutes.FUEL_COUPON_BATCH_DETAIL.replace(":id", b.id)}>
                  Open
                </Link>
              </td>
            </tr>
          ))}
        </ListTable>
      )}
    </div>
  );
}
