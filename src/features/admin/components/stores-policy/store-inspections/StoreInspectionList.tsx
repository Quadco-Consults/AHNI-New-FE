"use client";

/** Store Inspection Reports (manual 4.25): physical counts of a store against its system stock. */
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminRoutes } from "@/constants/RouterConstants";
import { ListTable, PageHeader, StatusPill, fmtDate, inputClass, td, tdNum } from "@/components/workflow/RecordUi";
import { INSPECTION_TONES, storeInspections, useStoreOptions } from "@/features/admin/controllers/storesPolicyController";

export default function StoreInspectionList() {
  const [store, setStore] = useState("");
  const [status, setStatus] = useState("");
  const { data: stores } = useStoreOptions();
  const { data = [], isLoading, error } = storeInspections.useList({ store });
  const rows = status ? data.filter((r) => r.status === status) : data;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title="Store inspections"
        subtitle="Physical count of a store against the system quantities, with the condition of each item. The inspector counts with a witness; someone else reviews the report."
        actions={
          <Link href={AdminRoutes.STORE_INSPECTION_CREATE}>
            <Button className="gap-2">
              <Plus size={16} /> New inspection
            </Button>
          </Link>
        }
      />
      <div className="flex flex-wrap gap-3">
        <select className={`${inputClass} !w-72`} value={store} onChange={(e) => setStore(e.target.value)} aria-label="Store">
          <option value="">All stores</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select className={`${inputClass} !w-48`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="REVIEWED">Reviewed</option>
        </select>
      </div>
      <ListTable
        head={["Report no.", "Store", "Date", "Inspector", "Witness", "Items", "With variance", "Status", ""]}
        isLoading={isLoading}
        error={error}
        empty={rows.length === 0}
      >
        {rows.map((r) => {
          const variances = r.lines.filter((l) => l.variance !== null && Number(l.variance) !== 0).length;
          return (
            <tr key={r.id} className="border-t border-gray-100">
              <td className={`${td} font-medium text-gray-900`}>{r.report_number}</td>
              <td className={td}>{r.store_name}</td>
              <td className={td}>{fmtDate(r.inspection_date)}</td>
              <td className={td}>{r.inspected_by_name || "-"}</td>
              <td className={td}>{r.witnessed_by_name || <span className="text-amber-700">Not named</span>}</td>
              <td className={tdNum}>{r.lines.length}</td>
              <td className={tdNum}>{variances ? <span className="font-semibold text-red-700">{variances}</span> : 0}</td>
              <td className={td}>
                <StatusPill status={r.status} tones={INSPECTION_TONES} />
              </td>
              <td className={`${td} text-right`}>
                <Link className="text-blue-700 hover:underline" href={AdminRoutes.STORE_INSPECTION_DETAIL.replace(":id", r.id)}>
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
