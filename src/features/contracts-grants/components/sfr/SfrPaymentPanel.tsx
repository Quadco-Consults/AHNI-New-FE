"use client";

/**
 * Paying the sub-recipient back for an approved SFR (manual: reimburse approved spending, up to the
 * award). The amount is set when the Director of Finance approves; C&G raises it here as an ordinary
 * disbursement (payment request to Finance), linked to the SFR so it shows as paid.
 */
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SectionCard, fmtDate, money } from "@/components/workflow/RecordUi";
import SubGrantPaymentForm from "../modals/SubGrantPaymentForm";
import { Sfr, sfrs } from "@/features/contracts-grants/controllers/sfrController";

export default function SfrPaymentPanel({ sfr }: { sfr: Sfr }) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const p = sfr.payment;
  if (!p || p.state === "none") return null;
  return (
    <SectionCard title="Payment to the sub-recipient" subtitle="The approved spending is paid back, up to what is left of the award.">
      <dl className="grid max-w-md grid-cols-2 gap-y-2 text-sm">
        <dt className="text-gray-500">Due (approved spending)</dt>
        <dd className="text-right tabular-nums">{money(p.due_ngn)}</dd>
        <dt className="text-gray-500">Status</dt>
        <dd className="text-right">
          {p.state === "paid" ? `Paid ${fmtDate(p.paid_date)}` : p.state === "requested" ? "Payment request with Finance" : "Not raised yet"}
        </dd>
      </dl>
      {p.state === "due" && (
        <Button className="mt-4" onClick={() => setOpen(true)}>
          Raise payment
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pay back {sfr.sfr_number}</DialogTitle>
          </DialogHeader>
          <SubGrantPaymentForm
            subGrantId={p.sub_grant}
            payeeName={p.payee}
            awardId={sfr.award}
            prefill={{ ...(p.prefill || {}), description: `Replenishment for ${sfr.sfr_number} (approved spending)` }}
            link={{ sfr: sfr.id }}
            onDone={() => {
              setOpen(false);
              qc.invalidateQueries({ queryKey: [sfrs.key] });
              qc.invalidateQueries({ queryKey: ["subGrantDisbursements", p.sub_grant] });
            }}
          />
        </DialogContent>
      </Dialog>
    </SectionCard>
  );
}
