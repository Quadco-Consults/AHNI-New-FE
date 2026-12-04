"use client";

/**
 * Finance prepares the payment voucher for an HR-approved payroll (manual md 646-675), naming who
 * reviews it (Finance Manager), authorises it (Director of Finance) and approves it (Managing
 * Director). The preparer and the three signers must be four different people. Salaries are paid
 * only once the voucher is approved.
 */
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApprovalPeople } from "@/features/auth/controllers/useApprovalPeople";
import { useGetBankAccounts } from "@/features/finance/controllers/bankReconciliationController";
import { formatPayrollMonth, preparePayrollVoucher } from "@/features/finance/controllers/payrollPaymentController";
import { apiMessage, getMe, listRows, naira } from "@/features/finance/utils/financeApi";
import { localISODate } from "@/utils/localDate";

type Props = {
  open: boolean;
  onClose: () => void;
  payroll: { id: string; month: string; total_net_payment: number; total_employees?: number } | null;
  onPrepared?: () => void;
};

export default function PreparePayrollVoucherDialog({ open, onClose, payroll, onPrepared }: Props) {
  const queryClient = useQueryClient();
  const me = getMe();
  const { reviewerOptions, authorizerOptions, approverOptions, isLoading } = useApprovalPeople({ enabled: open });
  const { data: banksRes } = useGetBankAccounts({ is_active: true } as any);
  const banks = listRows(banksRes).filter((b: any) => (b.currency || "NGN") === "NGN");
  const [form, setForm] = useState({ bank_account_id: "", reviewer_id: "", authorizer_id: "", approver_id: "", payment_date: localISODate() });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setForm({ bank_account_id: "", reviewer_id: "", authorizer_id: "", approver_id: "", payment_date: localISODate() });
  }, [open]);

  // The preparer can't sign, and nobody can hold two roles
  const notMe = (opts: { label: string; value: string }[]) => opts.filter((o) => o.value !== me.id);
  const problem = useMemo(() => {
    if (!form.bank_account_id) return "Choose the bank account salaries are paid from.";
    if (!form.reviewer_id || !form.authorizer_id || !form.approver_id) return "Choose the reviewer, authoriser and approver.";
    const ids = [me.id, form.reviewer_id, form.authorizer_id, form.approver_id];
    if (new Set(ids).size < 4) return "You, the reviewer, the authoriser and the approver must be four different people (segregation of duties).";
    return null;
  }, [form, me.id]);

  const submit = async () => {
    if (!payroll || problem) return;
    setBusy(true);
    try {
      const r = await preparePayrollVoucher(payroll.id, { ...form, payment_date: form.payment_date || undefined });
      toast.success(r?.message || "Voucher prepared");
      await queryClient.invalidateQueries({ queryKey: ["payment-vouchers"] });
      onPrepared?.();
      onClose();
    } catch (e) {
      toast.error(apiMessage(e, "The voucher could not be prepared."));
    } finally {
      setBusy(false);
    }
  };

  const pick = (label: string, key: "reviewer_id" | "authorizer_id" | "approver_id", options: { label: string; value: string }[]) => (
    <div className="space-y-1">
      <Label>{label} *</Label>
      <Select value={form[key]} onValueChange={(v) => setForm({ ...form, [key]: v })}>
        <SelectTrigger><SelectValue placeholder={isLoading ? "Loading..." : "Choose a person"} /></SelectTrigger>
        <SelectContent>
          {notMe(options).length === 0 ? (
            <SelectItem value="none" disabled>No one with this authority</SelectItem>
          ) : (
            notMe(options).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)
          )}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Prepare payment voucher</DialogTitle>
          <DialogDescription>
            {payroll ? `Payroll for ${formatPayrollMonth(payroll.month)}: ${naira(payroll.total_net_payment)} net` : ""}
            {payroll?.total_employees ? ` to ${payroll.total_employees} staff` : ""}. Salaries are paid only after this
            voucher is reviewed, authorised and approved.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Pay from bank account *</Label>
            <Select value={form.bank_account_id} onValueChange={(v) => setForm({ ...form, bank_account_id: v })}>
              <SelectTrigger><SelectValue placeholder="Choose a naira bank account" /></SelectTrigger>
              <SelectContent>
                {banks.length === 0 ? (
                  <SelectItem value="none" disabled>No naira bank accounts</SelectItem>
                ) : (
                  banks.map((b: any) => (
                    <SelectItem key={b.id} value={String(b.id)}>{b.account_name} - {b.bank_name} ({b.account_number})</SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          {pick("Reviewer (Finance Manager)", "reviewer_id", reviewerOptions)}
          {pick("Authoriser (Director of Finance)", "authorizer_id", authorizerOptions)}
          {pick("Approver (Managing Director)", "approver_id", approverOptions)}
          <div className="space-y-1">
            <Label>Payment date</Label>
            <Input type="date" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} />
          </div>
          {problem && <p className="text-xs text-muted-foreground">{problem}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={busy || !!problem}>{busy ? "Preparing..." : "Prepare voucher"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
