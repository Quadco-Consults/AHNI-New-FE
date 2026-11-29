"use client";

/**
 * A payment voucher's approval and payment: Review (Finance Manager) -> Authorise (Director of
 * Finance) -> Approve (Managing Director) -> Mark paid. Paying posts it to the books (Dr the
 * project's expense and taxes withheld / Cr the bank) and releases the grant's deferred revenue.
 * There was no way to do any of this from the screen, so vouchers never reached the ledger.
 */
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { localISODate } from "@/utils/localDate";

const STEPS: { status: string[]; action: string; label: string; who: string }[] = [
  { status: ["DRAFT", "PENDING_REVIEW"], action: "review", label: "Review", who: "Finance Manager" },
  { status: ["PENDING_AUTHORISATION"], action: "authorise", label: "Authorise", who: "Director of Finance" },
  { status: ["PENDING_APPROVAL"], action: "approve", label: "Approve", who: "Managing Director" },
];

const errorOf = (e: any) => {
  const d = e?.response?.data;
  const errs = d?.errors || d?.data;
  if (errs && typeof errs === "object") {
    const first = Object.values(errs).flat()[0];
    if (first) return String(first);
  }
  return d?.message || d?.detail || "The request failed.";
};

export default function VoucherWorkflowPanel({ pv }: { pv: any }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [payDate, setPayDate] = useState(localISODate());
  const [reference, setReference] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");

  if (!pv) return null;
  const status: string = pv.status;
  const step = STEPS.find((s) => s.status.includes(status));
  const canPay = status === "APPROVED" || status === "ISSUED";
  const canCancel = !["PAID", "CANCELLED"].includes(status);
  const bank = pv.bank_account_details;

  const run = async (action: string, body: any = {}) => {
    setBusy(true);
    try {
      const r = await AxiosWithToken.post(`finance/payment-vouchers/${pv.id}/${action}/`, body);
      toast.success(r.data?.message || "Done");
      setCancelling(false);
      await queryClient.invalidateQueries({ queryKey: ["payment-voucher", String(pv.id)] });
      queryClient.invalidateQueries({ queryKey: ["payment-vouchers"] });
    } catch (e) {
      toast.error(errorOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="no-print rounded-lg border p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold">Approval &amp; payment</p>
          <p className="text-xs text-muted-foreground">
            Prepared {pv.prepared_by_details?.name ? `by ${pv.prepared_by_details.name}` : ""}
            {pv.reviewed_by_details?.name ? ` · reviewed by ${pv.reviewed_by_details.name}` : ""}
            {pv.authorised_by_details?.name ? ` · authorised by ${pv.authorised_by_details.name}` : ""}
            {pv.approved_by_details?.name ? ` · approved by ${pv.approved_by_details.name}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {step && (
            <Button size="sm" disabled={busy} onClick={() => run(step.action)} title={step.who}>
              {step.label}
            </Button>
          )}
          {canCancel && !cancelling && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setCancelling(true)}>
              Cancel voucher
            </Button>
          )}
        </div>
      </div>

      {step && (
        <p className="text-xs text-muted-foreground">Next: {step.label.toLowerCase()} ({step.who}).</p>
      )}

      {canPay && (
        <div className="flex flex-wrap items-end gap-2 rounded-md bg-muted/40 p-3">
          <div>
            <label className="text-xs text-muted-foreground">Payment date</label>
            <Input type="date" value={payDate} max={localISODate()} onChange={(e) => setPayDate(e.target.value)} className="h-9 w-40" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Bank / transfer reference</label>
            <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. FBN-TRF-0012" className="h-9 w-56" />
          </div>
          <Button size="sm" disabled={busy || !payDate}
            onClick={() => run("pay", { payment_date: payDate, payment_reference: reference || undefined })}>
            Mark paid
          </Button>
          <p className="w-full text-xs text-muted-foreground">
            Paid from {bank ? `${bank.account_name} (${bank.account_number})` : "— no bank account set —"}. This posts the
            payment to the ledger and charges it to {pv.fco || "the project"}.
          </p>
        </div>
      )}

      {status === "PAID" && pv.journal_entry_details && (
        <p className="text-sm">
          Paid {pv.payment_date}{pv.payment_reference ? ` · ref ${pv.payment_reference}` : ""} · posted as{" "}
          <span className="font-mono">{pv.journal_entry_details.entry_number}</span>
        </p>
      )}

      {cancelling && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[16rem]">
            <label className="text-xs text-muted-foreground">Reason for cancelling</label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} className="h-9" />
          </div>
          <Button size="sm" variant="destructive" disabled={busy || !reason.trim()}
            onClick={() => run("cancel", { cancellation_reason: reason.trim() })}>
            Confirm cancel
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setCancelling(false)}>Keep</Button>
        </div>
      )}
    </div>
  );
}
