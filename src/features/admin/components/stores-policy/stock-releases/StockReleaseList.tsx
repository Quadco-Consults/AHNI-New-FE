"use client";

/** Stock Release Forms (manual 4.25): items issued from a store to partners, field offices and sites. */
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminRoutes } from "@/constants/RouterConstants";
import { ListTable, PageHeader, StatusPill, fmtDate, inputClass, td, tdNum } from "@/components/workflow/RecordUi";
import {
  RECIPIENT_TYPES,
  RELEASE_TONES,
  labelOf,
  stockReleases,
  useProjectOptions,
  useStoreOptions,
} from "@/features/admin/controllers/storesPolicyController";

export default function StockReleaseList() {
  const [store, setStore] = useState("");
  const [status, setStatus] = useState("");
  const [project, setProject] = useState("");
  const { data: stores } = useStoreOptions();
  const { data: projects } = useProjectOptions();
  const { data = [], isLoading, error } = stockReleases.useList({ store, status, project });

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title="Stock releases"
        subtitle="Items released from a store to a partner, field office or site. Someone other than the requester approves; the store then releases the items with a waybill."
        actions={
          <Link href={AdminRoutes.STOCK_RELEASE_CREATE}>
            <Button className="gap-2">
              <Plus size={16} /> New stock release
            </Button>
          </Link>
        }
      />
      <div className="flex flex-wrap gap-3">
        <select className={`${inputClass} !w-64`} value={store} onChange={(e) => setStore(e.target.value)} aria-label="Store">
          <option value="">All stores</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select className={`${inputClass} !w-72`} value={project} onChange={(e) => setProject(e.target.value)} aria-label="Project">
          <option value="">All projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select className={`${inputClass} !w-44`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="APPROVED">Approved</option>
          <option value="RELEASED">Released</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>
      <ListTable
        head={["Release no.", "From store", "Recipient", "Type", "Items", "Waybill", "Raised", "Status", ""]}
        isLoading={isLoading}
        error={error}
        empty={data.length === 0}
      >
        {data.map((r) => (
          <tr key={r.id} className="border-t border-gray-100">
            <td className={`${td} font-medium text-gray-900`}>{r.release_number}</td>
            <td className={td}>{r.store_name}</td>
            <td className={td}>
              {r.recipient_name}
              {r.receiving_officer && <div className="text-xs text-gray-500">{r.receiving_officer}</div>}
            </td>
            <td className={td}>{labelOf(RECIPIENT_TYPES, r.recipient_type)}</td>
            <td className={tdNum}>{r.items.length}</td>
            <td className={td}>{r.waybill_number || "-"}</td>
            <td className={td}>
              {fmtDate(r.created_datetime)}
              <div className="text-xs text-gray-500">{r.created_by_name}</div>
            </td>
            <td className={td}>
              <StatusPill status={r.status} tones={RELEASE_TONES} />
            </td>
            <td className={`${td} text-right`}>
              <Link className="text-blue-700 hover:underline" href={AdminRoutes.STOCK_RELEASE_DETAIL.replace(":id", r.id)}>
                Open
              </Link>
            </td>
          </tr>
        ))}
      </ListTable>
    </div>
  );
}
