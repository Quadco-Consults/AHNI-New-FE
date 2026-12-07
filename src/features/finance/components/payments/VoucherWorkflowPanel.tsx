"use client";

/**
 * A payment voucher's approval and payment: Review (Finance Manager) -> Authorise (Director of
 * Finance) -> Approve (Managing Director) -> Mark paid. Paying posts it to the books (Dr the
 * project's expense and taxes withheld / Cr the bank) and releases the grant's deferred revenue.
 *
 * Each step belongs to the person named on the voucher (reviewer / authorizer / approver). The
 * preparer can never sign, and nobody signs two steps (segregation of duties). The approver must
 * also hold a Delegation of Authority ceiling covering the amount; the server checks that and its
 * refusal is shown as given.
 *
 * Payroll vouchers are approved here but paid from Payroll payments, which pays each staff member
 * and posts the salary entries.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirmDialog } from "@/components/ConfirmDialogHost";
import { localISODate } from "@/utils/localDate";
import { useApprovalPeople, approvalPersonLabel } from "@/features/auth/controllers/useApprovalPeople";
import GuardedButton from "@/features/finance/components/common/GuardedButton";
import PaymentMethodSelect, { paymentMethodProblem } from "./PaymentMethodSelect";
import { apiMessage, getMe, sameId } from "@/features/finance/utils/financeApi";

type Step = { status: string[]; action: string; label: string; who: string; named: string; verb: string };

const STEPS: Step[] = [
  { status: ["DRAFT", "PENDING_REVIEW"], action: "review", label: "Review", who: "HQ Finance", named: "reviewer", verb: "review" },
  { status: ["PENDING_AUTHORISATION"], action: "authorise", label: "Authorise", who: "Director of Finance", named: "authorizer", verb: "authorise" },
  { status: ["PENDING_APPROVAL"], action: "approve", label: "Approve", who: "an approver whose Delegation of Authority covers the amount", named: "approver", verb: "approve" },
];

export default function VoucherWorkflowPanel({ pv }: { pv: any }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [payDate, setPayDate] = useState(localISODate());
  const [reference, setReference] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [method, setMethod] = useState<string>(pv?.payment_method || "BANK_TRANSFER");
  const { reviewers, authorizers, approvers } = useApprovalPeople({ enabled: !!pv });
  const me = getMe();

  const people = useMemo(() => [...reviewers, ...authorizers, ...approvers], [reviewers, authorizers, approvers]);
  const nameOf = (id: any) => {
    if (!id) return "";
    if (sameId(id, me.id)) return "you";
    const u = people.find((p: any) => sameId(p.id, id));
    return u ? approvalPersonLabel(u) : "the person assigned";
  };

  if (!pv) return null;
  const status: string = pv.status;
  const step = STEPS.find((s) => s.status.includes(status));
  const isPayroll = !!pv.payroll_batch;
  // Finance records the payment, and not the person who approved the voucher (the server enforces it)
  const isFinance = me.inFinance || me.isAdmin;
  const approvedByMe = sameId((pv as any)?.approved_by ?? (pv as any)?.approved_by_details?.id, me.id);
  const canPay = !isPayroll && (status === "APPROVED" || status === "ISSUED") && isFinance && !approvedByMe;
  const canCancel = !["PAID", "CANCELLED"].includes(status);
  const bank = pv.bank_account_details;
  const amount = Number(pv.net_amount || pv.gross_amount || 0);

  // Mirrors the server's signer rule so the button says why before anyone clicks.
  const blockedReason = (s: Step): string | null => {
    const named = pv[s.named];
    if (named && !sameId(named, me.id)) return `Only ${nameOf(named)} can ${s.verb} this voucher. It was assigned to them.`;
    if (sameId(pv.prepared_by, me.id)) return `You prepared this voucher, so you can't ${s.verb} it (segregation of duties).`;
    const earlier = [pv.reviewed_by, pv.authorised_by].filter(Boolean);
    if (s.action !== "review" && earlier.some((e) => sameId(e, me.id))) {
      return `You already signed an earlier step, so you can't ${s.verb} it too (segregation of duties).`;
    }
    return null;
  };

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["payment-voucher", String(pv.id)] });
    queryClient.invalidateQueries({ queryKey: ["payment-vouchers"] });
  };

  const run = async (action: string, body: any = {}) => {
    setBusy(true);
    try {
      const r = await AxiosWithToken.post(`finance/payment-vouchers/${pv.id}/${action}/`, body);
      toast.success(r.data?.message || "Done");
      setCancelling(false);
      await refresh();
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const saveMethod = async () => {
    const problem = paymentMethodProblem(method, Number(pv.gross_amount || amount));
    if (problem) return toast.error(problem);
    setBusy(true);
    try {
      await AxiosWithToken.patch(`finance/payment-vouchers/${pv.id}/`, { payment_method: method });
      toast.success("Payment method saved");
      await refresh();
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const markPaid = async () => {
    const ok = await confirmDialog({
      title: `Mark ${pv.pv_number} as paid?`,
      description: "This posts the payment to the ledger. It cannot be undone from this screen.",
      confirmText: "Mark paid",
    });
    if (ok) run("pay", { payment_date: payDate, payment_reference: reference || undefined });
  };

  const signers: [string, string, any, any][] = [
    ["Reviewer (HQ Finance)", "reviewed", pv.reviewer, pv.reviewed_by_details],
    ["Authoriser (Director of Finance)", "authorised", pv.authorizer, pv.authorised_by_details],
    ["Approver (Delegation of Authority)", "approved", pv.approver, pv.approved_by_details],
  ];

  return (
    <div className="no-print rounded-lg border p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">Approval and payment</p>
          <p className="text-xs text-muted-foreground">
            Prepared{pv.prepared_by_details?.name ? ` by ${pv.prepared_by_details.name}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          {step && (
            <GuardedButton size="sm" disabled={busy} blockedReason={blockedReason(step)} onClick={() => run(step.action)}>
              {step.label}
            </GuardedButton>
          )}
          {canCancel && !cancelling && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setCancelling(true)}>
              Cancel voucher
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {signers.map(([label, done, named, signed]) => (
          <div key={label} className="rounded-md bg-muted/40 p-2 text-xs">
            <p className="font-medium">{label}</p>
            {signed?.name ? (
              <p className="text-green-700">Signed by {signed.name}</p>
            ) : named ? (
              <p className="text-muted-foreground">Assigned to {nameOf(named)}, not yet {done}</p>
            ) : (
              <p className="text-muted-foreground">Not assigned</p>
            )}
          </div>
        ))}
      </div>

      {step && (
        <p className="text-xs text-muted-foreground">
          Next: {step.label.toLowerCase()} ({step.who}).
        </p>
      )}

      {status === "DRAFT" && (
        <div className="flex flex-wrap items-end gap-2 rounded-md bg-muted/40 p-3">
          <div className="w-72">
            <label className="text-xs text-muted-foreground">Payment method</label>
            <PaymentMethodSelect value={method} onChange={setMethod} amount={Number(pv.gross_amount || amount)} disabled={busy} />
          </div>
          <Button size="sm" variant="outline" disabled={busy || method === pv.payment_method} onClick={saveMethod}>
            Save method
          </Button>
        </div>
      )}

      {isPayroll && !["PAID", "CANCELLED"].includes(status) && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          This is a payroll voucher. Once approved it is paid from{" "}
          <Link href="/dashboard/finance/pending-payments" className="font-medium underline">Payroll payments</Link>,
          which pays each staff member and posts the salary entries. It cannot be marked paid here.
        </div>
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
          <Button size="sm" disabled={busy || !payDate} onClick={markPaid}>
            Mark paid
          </Button>
          <p className="w-full text-xs text-muted-foreground">
            Paid from {bank ? `${bank.account_name} (${bank.account_number})` : "(no bank account set)"}. This posts the
            payment to the ledger and charges it to {pv.fco || "the project"}.
          </p>
        </div>
      )}

      {status === "PAID" && pv.journal_entry_details && (
        <p className="text-sm">
          Paid {pv.payment_date}{pv.payment_reference ? `, ref ${pv.payment_reference}` : ""}, posted as{" "}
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
