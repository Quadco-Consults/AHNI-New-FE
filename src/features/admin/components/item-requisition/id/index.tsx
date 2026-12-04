"use client";

/**
 * One store requisition: the items asked for against what the store has, who approves it, and
 * the next step (approve / reject for the approver, issue for the store keeper). Buttons the
 * viewer can't use stay visible, disabled, with the server's reason.
 */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { AdminRoutes } from "@/constants/RouterConstants";
import {
  KV,
  ListTable,
  PageHeader,
  ReasonButton,
  SectionCard,
  ServerProblems,
  StatusPill,
  fmtDateTime,
  qty,
  td,
  tdNum,
} from "@/components/workflow/RecordUi";
import { apiCall, problemsOf } from "@/lib/apiResource";
import { useGetSingleItemRequisition } from "@/features/admin/controllers/itemRequisitionController";
import { useGetStoreInventory } from "@/features/admin/controllers/itemStoreStockController";

const TONES = { PENDING: "pending", APPROVED: "underReview", ISSUED: "approved", REJECTED: "rejected", CANCELLED: "rejected" } as const;
const name = (u: any) => (u ? u.full_name || [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email : "");

export default function ItemRequisitionDetailPage() {
  const { id } = useParams() as { id: string };
  const qc = useQueryClient();
  const { data, isLoading, error } = useGetSingleItemRequisition(id || "", !!id);
  const r: any = (data as any)?.data;
  const storeId = String(r?.store ?? r?.store_detail?.id ?? "");
  const { data: inv } = useGetStoreInventory(storeId, !!storeId && r?.status !== "ISSUED");
  const stock: any[] = (inv as any)?.data?.results || [];
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");

  const act = async (action: "approve" | "reject" | "issue" | "cancel", done: string, body: any = {}) => {
    setProblems([]);
    setBusy(action);
    try {
      await apiCall(() => AxiosWithToken.post(`/admins/inventory/item-requisitions/${id}/${action}/`, body));
      if (action === "cancel") setCancelling(false);
      toast.success(done);
      qc.invalidateQueries();
    } catch (e) {
      setProblems(problemsOf(e));
    } finally {
      setBusy("");
    }
  };

  if (isLoading) return <p className="text-sm text-gray-500">Loading...</p>;
  if (error || !r) return <p className="text-sm text-gray-600">This requisition could not be loaded, or it is not in your office.</p>;

  const a = r.actions || {};
  const lines: any[] = [...(r.consummables || [])].sort((x: any, y: any) => String(x.created_datetime).localeCompare(String(y.created_datetime)));
  const number = r.requisition_number || String(r.id).slice(0, 8).toUpperCase();
  const held: Record<string, number> = {};
  (r.reserved || []).forEach((x: any) => { held[String(x.item)] = Number(x.quantity); });
  const stage =
    r.status === "CANCELLED"
      ? `Cancelled by ${name(r.cancelled_by)} on ${fmtDateTime(r.cancelled_datetime)}${r.cancel_reason ? `: ${r.cancel_reason}` : "."}`
      : r.status === "ISSUED"
      ? `Issued by ${name(r.issued_by)} on ${fmtDateTime(r.issued_datetime)}.`
      : r.status === "APPROVED"
        ? `Approved by ${name(r.approved_by)}. The quantities are held in the store until the store keeper issues them.`
        : r.status === "REJECTED"
          ? `Rejected by ${name(r.rejected_by)} on ${fmtDateTime(r.rejected_datetime)}.`
          : `Waiting for ${name(r.approver_detail) || "Admin"} to approve it.`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Store requisition ${number}`}
        backHref={AdminRoutes.ITEM_REQUISITION}
        backLabel="Item requisitions"
        status={<StatusPill status={r.status} tones={TONES as any} />}
        subtitle={stage}
        actions={
          <>
            <Link href={`/dashboard/admin/item-requisition/${id}/document`}>
              <Button variant="outline">
                <FileText size={16} /> Requisition form
              </Button>
            </Link>
            {r.status === "PENDING" && (
              <Link href={a.edit ? "#" : `/dashboard/admin/item-requisition/create?id=${id}`} aria-disabled={!!a.edit} title={a.edit || undefined}>
                <Button variant="outline" disabled={!!a.edit}>Edit</Button>
              </Link>
            )}
          </>
        }
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />

      <SectionCard title="Request">
        <dl className="grid gap-4 text-sm md:grid-cols-3">
          <KV k="Requested by" v={name(r.created_by)} />
          <KV k="Department" v={r.department?.name} />
          <KV k="Date" v={fmtDateTime(r.created_datetime)} />
          <KV k="Store" v={r.store_detail ? `${r.store_detail.name} (${r.store_detail.code})` : r.store_name} />
          <KV k="Requisition number" v={number} />
          <KV k="Approver (Admin)" v={name(r.approver_detail) || "Not named"} />
          <KV k="Purpose / remark" v={r.note} />
        </dl>
      </SectionCard>

      <SectionCard title="Items">
        <ListTable
          head={[
            "S/N",
            "Item",
            "Unit",
            "Requested",
            ...(r.status === "APPROVED" ? ["Held for this requisition"] : []),
            r.status === "ISSUED" ? "Issued" : r.status === "APPROVED" ? "Available to others" : "Available in store",
          ]}
          empty={!lines.length}
        >
          {lines.map((l, i) => {
            const s = stock.find((x) => String(x.item) === String(l.item?.id));
            const h = held[String(l.item?.id)];
            const short = r.status === "PENDING" && s && Number(s.available_quantity) < Number(l.quantity);
            return (
              <tr key={l.id} className="border-t border-gray-100">
                <td className={td}>{i + 1}</td>
                <td className={td}>{l.item?.name}</td>
                <td className={td}>{l.item?.uom || "-"}</td>
                <td className={tdNum}>{qty(l.quantity)}</td>
                {r.status === "APPROVED" && <td className={tdNum}>{h != null ? qty(h) : "Not held"}</td>}
                <td className={`${tdNum} ${short ? "font-semibold text-red-700" : ""}`}>
                  {r.status === "ISSUED" ? qty(l.quantity) : r.status === "CANCELLED" || r.status === "REJECTED" ? "-" : s ? qty(s.available_quantity) : "Not stocked"}
                  {short ? " (not enough)" : ""}
                </td>
              </tr>
            );
          })}
        </ListTable>
      </SectionCard>

      {(r.status === "PENDING" || r.status === "APPROVED") && (
        <SectionCard title="Next step">
          <div className="flex flex-wrap gap-4">
            {r.status === "PENDING" && (
              <>
                <ReasonButton disabledReason={busy ? "Working..." : a.approve} onClick={() => act("approve", "Requisition approved.")}>
                  Approve
                </ReasonButton>
                <ReasonButton variant="outline" disabledReason={busy ? "Working..." : a.reject} onClick={() => act("reject", "Requisition rejected.")}>
                  Reject
                </ReasonButton>
              </>
            )}
            {r.status === "APPROVED" && (
              <ReasonButton disabledReason={busy ? "Working..." : a.issue} onClick={() => act("issue", "Items issued; the store's stock and bin cards are updated.")}>
                Issue items
              </ReasonButton>
            )}
            <ReasonButton variant="outline" disabledReason={busy ? "Working..." : a.cancel} onClick={() => setCancelling(true)}>
              Cancel requisition
            </ReasonButton>
          </div>
          {cancelling && (
            <div className="mt-4 space-y-2 rounded-md border border-gray-200 p-4">
              <label className="block text-sm font-medium text-gray-700" htmlFor="cancel-reason">
                Why is it cancelled? {r.status === "APPROVED" ? "The held quantities go back to available." : ""}
              </label>
              <textarea
                id="cancel-reason"
                className="w-full rounded-md border border-gray-300 p-2 text-sm"
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. The training was postponed"
              />
              <div className="flex gap-3">
                <ReasonButton
                  disabledReason={busy ? "Working..." : !reason.trim() ? "Give the reason first." : undefined}
                  onClick={() => act("cancel", "Requisition cancelled.", { reason })}
                >
                  Confirm cancel
                </ReasonButton>
                <Button variant="ghost" onClick={() => setCancelling(false)}>Keep it</Button>
              </div>
            </div>
          )}
        </SectionCard>
      )}
    </div>
  );
}
