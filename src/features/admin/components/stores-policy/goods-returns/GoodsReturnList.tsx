"use client";

/** Return / Repair to Vendor (manual 4.25): goods sent back to the vendor against a GRN. */
import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminRoutes } from "@/constants/RouterConstants";
import { ListTable, PageHeader, StatusPill, fmtDate, inputClass, money, td, tdNum } from "@/components/workflow/RecordUi";
import {
  RETURN_REASONS,
  RETURN_STATUS,
  RETURN_TONES,
  goodsReturns,
  labelOf,
  useGrnOptions,
} from "@/features/admin/controllers/storesPolicyController";

export default function GoodsReturnList() {
  const search = useSearchParams();
  const [grn, setGrn] = useState(search?.get("grn") || "");
  const [status, setStatus] = useState("");
  const { data: grns } = useGrnOptions();
  const { data = [], isLoading, error } = goodsReturns.useList({ grn, status });

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title="Return / Repair to Vendor"
        subtitle="Goods received on a GRN that go back to the vendor for replacement, repair, credit or refund. Raise it with the vendor's Returned Goods Authorization (RGA) number; someone other than the requester authorises it; the store then ships the goods."
        actions={
          <Link href={`${AdminRoutes.GOODS_RETURN_CREATE}${grn ? `?grn=${grn}` : ""}`}>
            <Button className="gap-2">
              <Plus size={16} /> New return
            </Button>
          </Link>
        }
      />
      <div className="flex flex-wrap gap-3">
        <select className={`${inputClass} !w-80`} value={grn} onChange={(e) => setGrn(e.target.value)} aria-label="Goods received note">
          <option value="">All goods received notes</option>
          {grns.map((g) => (
            <option key={g.id} value={g.id}>
              {g.number} {g.vendor ? `- ${g.vendor}` : ""}
            </option>
          ))}
        </select>
        <select className={`${inputClass} !w-56`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          {Object.entries(RETURN_STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <ListTable
        head={["Return no.", "RGA no.", "Vendor", "PO", "Reason", "Remedy", "Value", "Raised", "Status", ""]}
        isLoading={isLoading}
        error={error}
        empty={data.length === 0}
      >
        {data.map((r) => (
          <tr key={r.id} className="border-t border-gray-100">
            <td className={`${td} font-medium text-gray-900`}>{r.return_number}</td>
            <td className={td}>{r.rga_number || <span className="text-amber-700">Not yet</span>}</td>
            <td className={td}>{r.vendor || "-"}</td>
            <td className={td}>{r.purchase_order || "-"}</td>
            <td className={td}>{labelOf(RETURN_REASONS, r.reason)}</td>
            <td className={td}>{r.remedy.charAt(0) + r.remedy.slice(1).toLowerCase()}</td>
            <td className={tdNum}>{money(r.total_value)}</td>
            <td className={td}>
              {fmtDate(r.created_datetime)}
              <div className="text-xs text-gray-500">{r.created_by_name}</div>
            </td>
            <td className={td}>
              <StatusPill status={r.status} label={RETURN_STATUS[r.status]} tones={RETURN_TONES} />
            </td>
            <td className={`${td} text-right`}>
              <Link className="text-blue-700 hover:underline" href={AdminRoutes.GOODS_RETURN_DETAIL.replace(":id", r.id)}>
                Open
              </Link>
            </td>
          </tr>
        ))}
      </ListTable>
    </div>
  );
}
