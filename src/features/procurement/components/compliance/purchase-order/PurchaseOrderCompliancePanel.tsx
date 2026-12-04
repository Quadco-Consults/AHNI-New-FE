"use client";

/**
 * Staff panel above the purchase order document: validity and delivery dates (Manual 4.11), the
 * "Extend delivery" action (4.16), liquidated damages (4.21), advance payment (4.17), the
 * supplementary order link (4.12), the supplier's due diligence and the justifications.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CalendarClock, Gavel } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LoadingSpinner } from "@/components/Loading";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useGetSinglePurchaseOrder } from "@/features/procurement/controllers";
import {
  PO_VALIDITY_DAYS,
  naira,
  problemsOf,
  useExtendPurchaseOrderDelivery,
  usePatchPurchaseOrder,
  usePurchaseOrderLiquidatedDamages,
} from "@/features/procurement/controllers/complianceController";
import { Field, InfoNote, OkNote, PolicyProblems, ReasonButton, SectionCard, StatusBadge, fmtDate } from "../ComplianceUi";
import { SupplierDueDiligenceSummary } from "../due-diligence/DueDiligenceList";
import { LinkedJustifications } from "../justifications/JustificationList";

const idOf = (v: any) => (v && typeof v === "object" ? v.id : v) || null;

function ExtendDeliveryDialog({ poId, current, open, onOpenChange }: { poId: string; current?: string | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const extend = useExtendPurchaseOrderDelivery(poId);
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const disabledReason = !date
    ? "Choose the new delivery date."
    : current && date <= current
    ? `The new date must be after the current one (${fmtDate(current)}).`
    : !reason.trim()
    ? "Give the reason; an extension is only for causes beyond the supplier's control (Manual 4.16)."
    : null;

  const onSave = async () => {
    setProblems([]);
    try {
      const res = await extend.mutateAsync({ revised_delivery_date: date, reason: reason.trim() });
      toast.success(res.message);
      onOpenChange(false);
      setDate("");
      setReason("");
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Extend delivery</DialogTitle>
          <DialogDescription>
            Grant the supplier a new delivery date at their request, for causes beyond their control. Liquidated damages then run
            from the new date (Manual 4.16, 4.21).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <PolicyProblems problems={problems} title="The extension was refused" />
          <p className="text-sm text-gray-600">Current delivery date: {current ? fmtDate(current) : "not set"}</p>
          <Field label="New delivery date" required>
            <Input type="date" value={date} min={current || undefined} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Reason" required>
            <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Port strike delayed clearing of the consignment (supplier's letter of 2 Dec)" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <ReasonButton disabledReason={disabledReason} onClick={onSave} disabled={extend.isPending}>
              {extend.isPending ? "Saving..." : "Extend delivery"}
            </ReasonButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function PurchaseOrderCompliancePanel({ poId }: { poId: string }) {
  const { data, isLoading } = useGetSinglePurchaseOrder(poId, !!poId);
  const po: any = (data as any)?.data;
  const approved = ["APPROVED", "AGREED"].includes(String(po?.status_level || "").toUpperCase());
  const effectiveDue = po?.revised_delivery_date || po?.delivery_date || null;
  const { data: ld, isLoading: ldLoading } = usePurchaseOrderLiquidatedDamages(poId, !!po && !!effectiveDue);
  const patch = usePatchPurchaseOrder(poId);
  const [extendOpen, setExtendOpen] = useState(false);
  const [delivery, setDelivery] = useState("");
  const [validity, setValidity] = useState("");
  const [problems, setProblems] = useState<string[]>([]);

  useEffect(() => {
    setDelivery(po?.delivery_date || "");
    setValidity(po?.validity_end_date || "");
  }, [po?.delivery_date, po?.validity_end_date]);

  if (isLoading) return <LoadingSpinner />;
  if (!po) return null;

  const saveDates = async () => {
    setProblems([]);
    try {
      await patch.mutateAsync({ delivery_date: delivery || null, validity_end_date: validity || null });
      toast.success("Dates saved.");
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const expired = po.validity_end_date && po.validity_end_date < today;
  const advancePct = Number(po.advance_payment_percent || 0);

  return (
    <div className="mx-auto mb-6 max-w-[900px] space-y-4 print:hidden">
      <PolicyProblems problems={problems} title="The change was refused" onDismiss={() => setProblems([])} />
      <div className="grid gap-4 md:grid-cols-2">
        <SectionCard
          title={
            <span className="flex items-center gap-2">
              <CalendarClock size={16} /> Validity and delivery
            </span>
          }
          subtitle={`Valid for ${PO_VALIDITY_DAYS} days from issue (Manual 4.11); fixed once the order is approved.`}
          actions={
            approved ? (
              <Button size="sm" variant="outline" onClick={() => setExtendOpen(true)}>
                Extend delivery
              </Button>
            ) : undefined
          }
        >
          {approved ? (
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-500">Issued</dt>
                <dd>{fmtDate(po.po_issuance_date || po.approved_date)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Valid until</dt>
                <dd className={expired ? "font-medium text-red-700" : ""}>
                  {fmtDate(po.validity_end_date)}
                  {expired ? " (expired)" : ""}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Delivery due</dt>
                <dd>{fmtDate(po.delivery_date)}</dd>
              </div>
              {po.revised_delivery_date && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Extended to</dt>
                  <dd className="font-medium">{fmtDate(po.revised_delivery_date)}</dd>
                </div>
              )}
              {po.delivery_extension_reason && <p className="pt-1 text-xs text-gray-600">Reason: {po.delivery_extension_reason}</p>}
              {!po.delivery_date && <InfoNote className="mt-2">No delivery date was set, so liquidated damages cannot be measured.</InfoNote>}
            </dl>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Delivery due date">
                  <Input type="date" value={delivery} onChange={(e) => setDelivery(e.target.value)} />
                </Field>
                <Field label="Valid until" help="Blank: 60 days from issue, set on approval.">
                  <Input type="date" value={validity} onChange={(e) => setValidity(e.target.value)} />
                </Field>
              </div>
              <Button size="sm" onClick={saveDates} disabled={patch.isPending}>
                {patch.isPending ? "Saving..." : "Save dates"}
              </Button>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title={
            <span className="flex items-center gap-2">
              <Gavel size={16} /> Liquidated damages (Manual 4.21)
            </span>
          }
          subtitle="1% of the contract sum for each full 5 working days of late delivery, deducted from the final payment."
        >
          {!effectiveDue ? (
            <p className="text-sm text-gray-500">No delivery date on the order.</p>
          ) : ldLoading ? (
            <LoadingSpinner />
          ) : ld ? (
            <div className="space-y-2 text-sm">
              {Number(ld.amount) > 0 ? (
                <PolicyProblems
                  tone="warning"
                  title={`${naira(ld.amount)} (${Number(ld.percent)}%) ${ld.final ? "to deduct" : "so far"}`}
                  problems={[
                    `${ld.working_days_late} working days late (${ld.periods} full period${ld.periods === 1 ? "" : "s"} of 5) from ${fmtDate(ld.delivery_due)} to ${fmtDate(ld.counted_to)}${ld.final ? ", when delivery was completed" : ", delivery still outstanding"}.`,
                  ]}
                />
              ) : (
                <OkNote>
                  None{ld.working_days_late ? ` yet (${ld.working_days_late} working day${ld.working_days_late === 1 ? "" : "s"} late)` : ""}. Delivery due {fmtDate(ld.delivery_due)}
                  {ld.delivered_on ? `, delivered ${fmtDate(ld.delivered_on)}` : ""}.
                </OkNote>
              )}
              <p className="text-xs text-gray-500">Contract sum {naira(ld.contract_sum)}. {ld.final ? "Final: delivery is complete." : "Counted to today while delivery is outstanding."}</p>
            </div>
          ) : null}
        </SectionCard>

        {(advancePct > 0 || po.is_supplementary) && (
          <SectionCard title="Payment terms and order type">
            <div className="space-y-2 text-sm">
              {advancePct > 0 && (
                <div>
                  <p>
                    Advance payment: <span className="font-medium">{advancePct}%</span> ({naira(po.advance_payment_amount)}) (Manual 4.17)
                  </p>
                  <p className="text-xs text-gray-600">
                    Guarantee: {po.advance_payment_guarantee_bank || "bank not recorded"}
                    {po.advance_payment_guarantee_expiry ? `, expires ${fmtDate(po.advance_payment_guarantee_expiry)}` : ""}
                    {po.advance_payment_guarantee_document && (
                      <>
                        {" "}
                        <a className="text-blue-700 underline" href={po.advance_payment_guarantee_document} target="_blank" rel="noreferrer">
                          document
                        </a>
                      </>
                    )}
                  </p>
                </div>
              )}
              {po.is_supplementary && (
                <p>
                  <StatusBadge status="SUBMITTED" label="Supplementary order" /> to{" "}
                  <Link className="text-blue-700 underline" href={`/dashboard/procurement/purchase-order/${idOf(po.original_purchase_order)}/details`}>
                    the original order
                  </Link>
                  {po.supplementary_justification && (
                    <>
                      {" "}
                      under{" "}
                      <Link className="text-blue-700 underline" href={`/dashboard/procurement/compliance/justifications/${idOf(po.supplementary_justification)}`}>
                        its memo
                      </Link>
                    </>
                  )}{" "}
                  (Manual 4.12).
                </p>
              )}
            </div>
          </SectionCard>
        )}

        <SupplierDueDiligenceSummary
          vendor={idOf(po.vendor)}
          vendorName={po.vendor_detail?.company_name}
          cba={idOf(po.cba)}
          solicitation={idOf(po.solicitation)}
          purchaseRequest={idOf(po.purchase_request)}
          returnTo={`/dashboard/procurement/purchase-order/${poId}/details`}
        />
      </div>

      <LinkedJustifications
        purchaseOrder={poId}
        suggest={approved ? ["SUPPLEMENTARY_ORDER"] : []}
        note={approved ? "To order more of these items above the approved amount, raise a supplementary order memo for this order (Manual 4.12)." : undefined}
      />

      <ExtendDeliveryDialog poId={poId} current={effectiveDue} open={extendOpen} onOpenChange={setExtendOpen} />
    </div>
  );
}
