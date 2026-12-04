"use client";

/** Framework agreements (manual 4.5.7): suppliers with agreed prices and terms for up to a year. */
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RouteEnum } from "@/constants/RouterConstants";
import { useVendorOptions } from "@/features/procurement/controllers/complianceController";
import { ListTable, PageHeader, StatusPill, fmtDate, inputClass, money, td, tdNum } from "@/components/workflow/RecordUi";
import { FA_CATEGORIES, FA_TONES, frameworkAgreements, isInForce } from "@/features/procurement/controllers/frameworkAgreementController";

export default function FrameworkAgreementList() {
  const [vendor, setVendor] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [active, setActive] = useState(false);
  const { data: vendors = [] } = useVendorOptions();
  const { data = [], isLoading, error } = frameworkAgreements.useList({ vendor, status, category, active: active ? "true" : "" });

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title="Framework agreements"
        subtitle="Agreed unit prices, lead times and terms with a supplier for up to one year, approved by the Managing Director. Purchase orders under an agreement are call-offs: no new tender, and prices must not exceed the agreed prices."
        actions={
          <Link href={RouteEnum.CREATE_FRAMEWORK_AGREEMENT}>
            <Button className="gap-2">
              <Plus size={16} /> New agreement
            </Button>
          </Link>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <select className={`${inputClass} !w-72`} value={vendor} onChange={(e) => setVendor(e.target.value)} aria-label="Supplier">
          <option value="">All suppliers</option>
          {vendors.map((v) => (
            <option key={v.id} value={v.id}>
              {v.company_name}
            </option>
          ))}
        </select>
        <select className={`${inputClass} !w-56`} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {FA_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select className={`${inputClass} !w-48`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="SUBMITTED">Submitted to the MD</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="TERMINATED">Terminated</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> In force today only
        </label>
      </div>
      <ListTable
        head={["Agreement", "Supplier", "Category", "Runs", "Ceiling", "Ordered", "Remaining", "Status", ""]}
        isLoading={isLoading}
        error={error}
        empty={data.length === 0}
      >
        {data.map((fa) => {
          const used = Number(fa.ceiling_amount) ? (Number(fa.ordered) / Number(fa.ceiling_amount)) * 100 : 0;
          return (
            <tr key={fa.id} className="border-t border-gray-100">
              <td className={td}>
                <div className="font-medium text-gray-900">{fa.agreement_number}</div>
                <div className="text-xs text-gray-500">{fa.title}</div>
              </td>
              <td className={td}>{fa.vendor_name}</td>
              <td className={td}>{fa.category}</td>
              <td className={`${td} whitespace-nowrap`}>
                {fmtDate(fa.start_date)}
                <div className="text-xs text-gray-500">to {fmtDate(fa.end_date)}</div>
              </td>
              <td className={tdNum}>{money(fa.ceiling_amount)}</td>
              <td className={tdNum}>
                {money(fa.ordered)}
                <div className="mt-1 h-1.5 w-24 rounded bg-gray-100 ml-auto">
                  <div className={`h-1.5 rounded ${used > 90 ? "bg-red-500" : "bg-blue-500"}`} style={{ width: `${Math.min(100, used)}%` }} />
                </div>
              </td>
              <td className={tdNum}>{money(fa.remaining)}</td>
              <td className={td}>
                <StatusPill status={fa.status} label={fa.status_display} tones={FA_TONES} />
                {fa.status === "APPROVED" && !isInForce(fa) && <div className="mt-1 text-xs text-gray-500">Not in force today</div>}
              </td>
              <td className={`${td} text-right`}>
                <Link className="text-blue-700 hover:underline" href={RouteEnum.FRAMEWORK_AGREEMENT_DETAILS.replace(":id", fa.id)}>
                  Open
                </Link>
              </td>
            </tr>
          );
        })}
      </ListTable>
    </div>
  );
}
