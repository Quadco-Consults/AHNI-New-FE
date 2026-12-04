"use client";

/** One Return / Repair to Vendor: details, items, workflow and the actions open to the user. */
import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf, useMe } from "@/lib/apiResource";
import {
  Field,
  KV,
  NoteDialog,
  PageHeader,
  ReasonButton,
  SectionCard,
  ServerProblems,
  StatusPill,
  Timeline,
  fmtDate,
  inputClass,
  money,
  qty,
  today,
} from "@/components/workflow/RecordUi";
import {
  RETURN_REASONS,
  RETURN_REMEDIES,
  RETURN_STATUS,
  RETURN_TONES,
  goodsReturns,
  labelOf,
} from "@/features/admin/controllers/storesPolicyController";

export default function GoodsReturnDetail() {
  const { id } = useParams() as { id: string };
  const { data: r, isLoading, error } = goodsReturns.useOne(id);
  const act = goodsReturns.useAction();
  const me = useMe();
  const [problems, setProblems] = useState<string[]>([]);
  const [closeOpen, setCloseOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnDate, setReturnDate] = useState(today());

  const run = async (action: string, payload?: Record<string, any>) => {
    setProblems([]);
    try {
      const res = await act.mutateAsync({ id, action, payload });
      toast.success(res.message || "Done.");
      return true;
    } catch (e) {
      setProblems(problemsOf(e));
      return false;
    }
  };

  if (isLoading) return <p className="p-6 text-sm text-gray-500">Loading...</p>;
  if (error || !r) return <p className="p-6 text-sm text-red-700">{(error as Error)?.message || "This return could not be loaded."}</p>;

  const busy = act.isPending ? "Working..." : null;
  const authoriseReason =
    r.status !== "DRAFT"
      ? "Only a draft return is authorised."
      : me.is(r.created_by_name)
      ? "You raised this return, so someone else must authorise it."
      : !r.rga_number
      ? "Record the vendor's RGA number first (edit the return)."
      : busy;
  const returnReason = r.status !== "AUTHORISED" ? "Goods go back after AHNi authorises the return." : busy;
  const closeReason = r.status !== "RETURNED" ? "Close it once the goods are back with the vendor and it has replaced, repaired, credited or refunded." : busy;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={AdminRoutes.GOODS_RETURNS}
        backLabel="All returns"
        title={`Return ${r.return_number}`}
        status={<StatusPill status={r.status} label={RETURN_STATUS[r.status]} tones={RETURN_TONES} />}
        subtitle={`${r.vendor || "Vendor"}${r.purchase_order ? `, purchase order ${r.purchase_order}` : ""}`}
        actions={
          <>
            {r.status === "DRAFT" && (
              <Link href={`${AdminRoutes.GOODS_RETURN_CREATE}?id=${r.id}`}>
                <Button variant="outline">Edit</Button>
              </Link>
            )}
            <Link href={AdminRoutes.GOODS_RETURN_DOCUMENT.replace(":id", r.id)}>
              <Button variant="outline">Return/Repair to Vendor form</Button>
            </Link>
          </>
        }
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <SectionCard title="Details">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <KV k="RGA number" v={r.rga_number || <span className="text-amber-700">Not recorded yet</span>} />
              <KV
                k="Goods received note"
                v={
                  <Link className="text-blue-700 hover:underline" href={AdminRoutes.GRN_DETAIL.replace(":id", r.grn)}>
                    Open GRN
                  </Link>
                }
              />
              <KV k="Reason" v={labelOf(RETURN_REASONS, r.reason)} />
              <KV k="Remedy" v={labelOf(RETURN_REMEDIES, r.remedy)} />
              <KV k="Shipping paid by" v={r.shipping_paid_by_vendor ? "Vendor" : "AHNi"} />
              <KV k="Return date" v={fmtDate(r.return_date)} />
              <div className="sm:col-span-2">
                <KV k="Details" v={r.reason_details || "-"} />
              </div>
              {r.outcome_note && (
                <div className="sm:col-span-2">
                  <KV k="Outcome" v={r.outcome_note} />
                </div>
              )}
            </dl>
          </SectionCard>

          <SectionCard title="Items">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3 text-right">Received</th>
                  <th className="py-2 pr-3 text-right">Returned</th>
                  <th className="py-2 pr-3 text-right">Unit value</th>
                  <th className="py-2 text-right">Value</th>
                </tr>
              </thead>
              <tbody>
                {r.items.map((it) => (
                  <tr key={it.id} className="border-t border-gray-100">
                    <td className="py-2 pr-3">{it.item_name || "-"}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{qty(it.received)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{qty(it.quantity)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{money(it.unit_value)}</td>
                    <td className="py-2 text-right tabular-nums">{money(it.value)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-gray-200 font-semibold">
                  <td colSpan={4} className="py-2 text-right">Total</td>
                  <td className="py-2 text-right tabular-nums">{money(r.total_value)}</td>
                </tr>
              </tfoot>
            </table>
          </SectionCard>
        </div>

        <div className="space-y-5">
          <SectionCard title="Workflow">
            <Timeline
              steps={[
                { label: "Raised", by: r.created_by_name, on: r.created_datetime, done: true },
                { label: "Return authorised by AHNi", by: r.authorised_by_name, on: r.authorised_at, done: !!r.authorised_at, current: r.status === "DRAFT" },
                { label: "Returned to the vendor", on: r.return_date, done: ["RETURNED", "CLOSED"].includes(r.status), current: r.status === "AUTHORISED" },
                { label: "Closed (replaced, repaired, credited or refunded)", done: r.status === "CLOSED", current: r.status === "RETURNED" },
              ]}
            />
          </SectionCard>
          <SectionCard title="Actions">
            <div className="flex flex-col gap-3">
              <ReasonButton disabledReason={authoriseReason} onClick={() => run("authorise")}>
                Authorise return
              </ReasonButton>
              <ReasonButton variant="outline" disabledReason={returnReason} onClick={() => setReturnOpen(true)}>
                Mark returned to vendor
              </ReasonButton>
              <ReasonButton variant="outline" disabledReason={closeReason} onClick={() => setCloseOpen(true)}>
                Close return
              </ReasonButton>
            </div>
          </SectionCard>
        </div>
      </div>

      <Dialog open={returnOpen} onOpenChange={setReturnOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark the goods returned</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-600">The returned quantities leave the store's stock.</p>
          <Field label="Return date" required>
            <input type="date" className={inputClass} value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReturnOpen(false)}>
              Cancel
            </Button>
            <ReasonButton
              disabledReason={!returnDate ? "Enter the return date." : busy}
              onClick={async () => (await run("mark-returned", { return_date: returnDate })) && setReturnOpen(false)}
            >
              Mark returned
            </ReasonButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <NoteDialog
        open={closeOpen}
        onOpenChange={setCloseOpen}
        title="Close the return"
        description="Record what the vendor did: replaced, repaired, credited or refunded."
        label="Outcome"
        confirmLabel="Close return"
        busy={act.isPending}
        onConfirm={async (note) => (await run("close", { note })) && setCloseOpen(false)}
      />
    </div>
  );
}

