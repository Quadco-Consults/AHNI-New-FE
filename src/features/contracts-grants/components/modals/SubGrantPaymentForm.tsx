"use client";

// Paying a sub-recipient: C&G records the disbursement (US dollars, like the sub-grant) and it becomes a
// payment request to Finance in naira, with the reviewer, authoriser and approver named here. Finance pays it
// on a payment voucher (an advance to the sub-recipient); the sub-recipient's SFRs then account for it.
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApprovalPeople } from "@/features/auth/controllers/useApprovalPeople";
import { useCreateSubGrantDisbursement } from "../../controllers/disbursementController";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export interface PaymentPrefill {
  amount_usd?: string | null;
  amount_ngn?: string | null;
  exchange_rate?: string | null;
  description?: string;
}

/**
 * `prefill` and `link` are used when paying back an approved SFR or a partner's fund request: the amount
 * comes from it, and the disbursement is linked to it so it shows as paid (partner_funds.link_new_disbursement).
 */
export default function SubGrantPaymentForm({
  subGrantId,
  payeeName,
  onDone,
  prefill,
  link,
  awardId,
}: {
  subGrantId: string;
  payeeName?: string;
  onDone: () => void;
  prefill?: PaymentPrefill;
  link?: { sfr?: string; fund_request?: string };
  awardId?: string;
}) {
  const { createSubGrantDisbursement, isLoading } = useCreateSubGrantDisbursement(subGrantId);
  // only staff with review / authorise / approve authority, as on the ordinary payment request
  const approval = useApprovalPeople();
  const lists = { reviewer: approval.reviewerOptions, authorizer: approval.authorizerOptions, approver: approval.approverOptions };
  const [f, setF] = useState({
    amount: prefill?.amount_usd || "", disbursement_date: today(), description: prefill?.description || "",
    tranche_number: "", reference_number: "",
    payment_to: payeeName || "", account_number: "", bank_name: "", exchange_rate: prefill?.exchange_rate || "",
    reviewer: "", authorizer: "", approver: "",
  });
  const set = (k: keyof typeof f) => (e: any) => setF({ ...f, [k]: e?.target ? e.target.value : e });
  const person = (k: "reviewer" | "authorizer" | "approver", label: string) => (
    <div>
      <Label>{label} *</Label>
      <Select value={f[k]} onValueChange={set(k)}>
        <SelectTrigger><SelectValue placeholder="Choose a person" /></SelectTrigger>
        <SelectContent>
          {lists[k].map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const submit = async () => {
    if (!f.amount || !f.description || !f.account_number || !f.bank_name || !f.reviewer || !f.authorizer || !f.approver) {
      return toast.error("Fill in the amount, description, the sub-recipient's bank details and the three approvers.");
    }
    const body = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== "")) as any;
    // paying a known naira figure: send it so the payment request is for exactly that amount
    if (prefill?.amount_ngn && f.amount === prefill.amount_usd && f.exchange_rate === prefill.exchange_rate) body.amount_ngn = prefill.amount_ngn;
    if (link?.sfr) body.sfr = link.sfr;
    if (link?.fund_request) body.fund_request = link.fund_request;
    if (awardId) body.sub_grant_award = awardId;
    try {
      await createSubGrantDisbursement(body);
      toast.success("Payment requested: Finance pays it once the payment request is approved");
      onDone();
    } catch (e: any) {
      toast.error(e?.data?.message ?? e?.message ?? "The payment could not be requested");
    }
  };

  return (
    <div className="space-y-4">
      {prefill?.amount_ngn && (
        <p className="rounded-md bg-blue-50 p-3 text-sm text-blue-900">
          Paying ₦{Number(prefill.amount_ngn).toLocaleString("en-NG", { minimumFractionDigits: 2 })}
          {prefill.exchange_rate ? ` (US$ amount at ₦${Number(prefill.exchange_rate).toLocaleString()} per US$)` : ""}.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label>Amount (US$) *</Label><Input type="number" step="0.01" value={f.amount} onChange={set("amount")} placeholder="e.g. 10000" /></div>
        <div><Label>Date *</Label><Input type="date" value={f.disbursement_date} onChange={set("disbursement_date")} /></div>
      </div>
      <div><Label>Description *</Label><Textarea value={f.description} onChange={set("description")} placeholder="e.g. First tranche, December 2026 to February 2027" /></div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div><Label>Tranche</Label><Input type="number" value={f.tranche_number} onChange={set("tranche_number")} /></div>
        <div><Label>Reference</Label><Input value={f.reference_number} onChange={set("reference_number")} /></div>
        <div><Label>Naira per US$</Label><Input type="number" step="0.0001" value={f.exchange_rate} onChange={set("exchange_rate")} placeholder="Blank = the sub-grant's rate" /></div>
      </div>
      <p className="text-sm font-medium">Pay to</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <div><Label>Sub-recipient</Label><Input value={f.payment_to} onChange={set("payment_to")} placeholder="Blank = the awarded organisation" /></div>
        <div><Label>Account number *</Label><Input value={f.account_number} onChange={set("account_number")} /></div>
        <div><Label>Bank *</Label><Input value={f.bank_name} onChange={set("bank_name")} /></div>
      </div>
      <p className="text-sm font-medium">Payment request approvals</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {person("reviewer", "Reviewer")}
        {person("authorizer", "Authoriser")}
        {person("approver", "Approver")}
      </div>
      <div className="flex justify-end">
        <Button onClick={submit} disabled={isLoading}>{isLoading ? "Requesting..." : "Request payment"}</Button>
      </div>
    </div>
  );
}
