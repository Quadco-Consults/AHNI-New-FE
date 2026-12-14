"use client";

import { localISODate } from "@/utils/localDate";
import { InfoTip } from "@/components/ui/info-tip";
import { financeFormHelp } from "@/content/fieldHelp/finance";
import { useState, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileText, User, DollarSign, AlertCircle, Calendar } from "lucide-react";
import { toast } from "sonner";

import { formatCurrencyAmount } from "@/features/finance/controllers/paymentDisbursementController";
import { useCreatePaymentVoucher } from "@/features/finance/controllers/paymentVoucherController";
import PaymentMethodSelect, { paymentMethodProblem } from "./PaymentMethodSelect";
import { useGetBankAccounts } from "@/features/finance/controllers/accountingController";
import { useGetChartOfAccounts } from "@/features/finance/controllers/accountingController";
import { useGetFCONumbers } from "@/features/finance/controllers/classificationsController";
import type { PendingPaymentRequest } from "@/features/finance/types/payment-disbursement.types";

const formSchema = z.object({
  bank_account_id: z.string().min(1, "Bank account is required"),
  payment_method: z.string().min(1, "Choose how it is paid"),
  // an advance to a sub-recipient needs none: the server charges the sub-recipient's advance account
  chart_account_id: z.string().optional(),
  // the FCO is the project's charge code: every payment is charged to one
  fco: z.string().optional(),
  // a flagged possible duplicate can only go ahead with a written reason
  confirm_not_duplicate: z.boolean().optional(),
  duplicate_reason: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface ProcessPaymentRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paymentRequest: PendingPaymentRequest;
  onSuccess?: () => void;
}

export default function ProcessPaymentRequestDialog({
  open,
  onOpenChange,
  paymentRequest,
  onSuccess,
}: ProcessPaymentRequestDialogProps) {
  const handleClose = () => {
    onOpenChange(false);
  };
  const { createPaymentVoucher, isLoading, isSuccess } = useCreatePaymentVoucher();

  // Fetch real bank accounts
  const { data: bankAccountsData } = useGetBankAccounts({ is_active: true });
  // the API returns a paged list ({ pagination, results }); older responses were a plain array
  // the list sends the requester's name; the request's own page sends the person (it crashed the dialog)
  const rb: any = (paymentRequest as any)?.requested_by;
  const requesterName: string = typeof rb === "string" ? rb
    : rb ? (rb.full_name || [rb.first_name, rb.last_name].filter(Boolean).join(" ") || rb.email || "") : "";
  const allBankAccounts = Array.isArray(bankAccountsData?.data) ? bankAccountsData.data : ((bankAccountsData?.data as any)?.results || []);
  // the request's project's naira bank accounts first (the list was all 83 accounts as "GTBank - number (₦0.00)")
  const prProjectId = String((paymentRequest as any)?.project?.id ?? (paymentRequest as any)?.project ?? "");
  const rank = (b: any) => (String(b.project?.id ?? b.project ?? "") === prProjectId ? 0 : 2)
    + ((b.currency || "NGN") === "NGN" && b.account_type !== "other" ? 0 : 1);
  const bankAccounts = [...allBankAccounts].sort((a: any, b: any) => rank(a) - rank(b) || String(a.account_name).localeCompare(String(b.account_name)));
  const bankLabel = (a: any) => `${a.account_name}${a.office_name ? ` (${a.office_name})` : ""} - ${a.currency === "USD" ? "$" : "₦"}${Number(a.book_balance ?? a.current_balance ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;

  // Fetch chart of accounts (active expense accounts)
  // Fetch chart of accounts (active expense accounts). Filtered here too: older API versions
  // ignored the filter and returned the first page of every account type.
  const { data: chartAccountsData } = useGetChartOfAccounts({
    is_active: true,
    account_type: 'EXPENSE' as any,
    page_size: 1000,
  });
  const chartAccounts = (Array.isArray(chartAccountsData?.data) ? chartAccountsData.data : []).filter(
    (a: any) => String(a.account_type || '').toUpperCase().startsWith('EXPENSE')
  );

  // FCOs (project charge codes); the request's own FCO / project's FCO is used when it has one
  const { data: fcoData } = useGetFCONumbers({ page_size: 1000 } as any);
  const fcos: any[] = (fcoData as any)?.data?.results ?? (fcoData as any)?.results ?? (fcoData as any)?.data ?? [];
  const pr: any = paymentRequest;
  const requestFco = pr?.fco?.code || pr?.fco?.name || pr?.fco_detail?.code || pr?.project?.fco_number?.code || "";
  const hasCharge = Boolean(pr?.project?.id || pr?.project || requestFco);
  const duplicates: any[] = Array.isArray(pr?.possible_duplicates) ? pr.possible_duplicates : [];

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      bank_account_id: "",
      payment_method: "BANK_TRANSFER",
      chart_account_id: "",
      fco: "",
      confirm_not_duplicate: false,
      duplicate_reason: "",
      notes: "",
    },
  });
  const confirmNotDuplicate = form.watch("confirm_not_duplicate");

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      form.reset({
        bank_account_id: "",
        payment_method: "BANK_TRANSFER",
        chart_account_id: "",
        fco: requestFco,
        confirm_not_duplicate: false,
        duplicate_reason: "",
        notes: "",
      });
    }
  }, [open, form]);

  // Default to the project's own bank account (each project has its own; set on the bank account)
  useEffect(() => {
    const src: any = paymentRequest;
    const projectId = String(src?.project?.id ?? src?.project ?? "");
    if (!open || !projectId || form.getValues("bank_account_id")) return;
    // only an obvious choice: the project's default naira account, or its only naira bank account
    const mine = bankAccounts.filter((b: any) => String(b.project?.id ?? b.project ?? "") === projectId
      && (b.currency || "NGN") === "NGN" && b.account_type !== "other");
    const own = mine.find((b: any) => b.is_default) ?? (mine.length === 1 ? mine[0] : undefined);
    if (own) form.setValue("bank_account_id", String(own.id));
  }, [open, bankAccounts.length, paymentRequest]);

  // Handle success
  useEffect(() => {
    if (isSuccess) {
      onSuccess?.();
      handleClose();
    }
  }, [isSuccess, onSuccess]);

  // Totals from the request's items (gross - WHT - pension - NHIS - stamp duty = net). The voucher
  // checks that arithmetic, so its gross is net + the deductions it records.
  const amounts = useMemo(() => {
    const num = (v: any) => (v === null || v === undefined || v === "" ? 0 : Number(v) || 0);
    const pr: any = paymentRequest;
    const items: any[] = Array.isArray(pr?.items) ? pr.items : Array.isArray(pr?.payment_items) ? pr.payment_items : [];
    const sum = (k: string) => items.reduce((t, it) => t + num(it?.[k]), 0);
    const wht = items.length ? sum("wht_deduction") : num(paymentRequest?.total_wht);
    const pension = items.length ? sum("pension_deduction") : num(paymentRequest?.total_pension);
    const nhis = items.length ? sum("nhis_deduction") : num(paymentRequest?.total_nhis);
    const stamp = items.length ? sum("stamp_duty") : 0;
    const vat = num(paymentRequest?.total_vat);
    const paye = num(paymentRequest?.total_paye);
    const net = num(paymentRequest?.net_amount) || (items.length ? sum("net_amount") : 0)
      || num(paymentRequest?.total_amount) || num(paymentRequest?.gross_amount);
    const round = (x: number) => Math.round(x * 100) / 100;
    const deductions = wht + pension + nhis + stamp + vat + paye;
    return { gross: round(net + deductions), wht: round(wht), pension: round(pension), nhis: round(nhis),
             stamp: round(stamp), vat: round(vat), paye: round(paye), net: round(net), deductions: round(deductions) };
  }, [paymentRequest]);

  const onSubmit = async (data: FormValues) => {
    try {
      // Use gross_amount for payment requests without payment items, otherwise use total_amount
      const grossAmount = amounts.gross;
      const netAmount = amounts.net;

      // Determine payee name based on payment type
      let payeeName = requesterName || "Unknown";

      // For Purchase Order payments, use vendor company name
      if (paymentRequest.payment_type === "PURCHASE_ORDER" && paymentRequest.vendor?.company_name) {
        payeeName = paymentRequest.vendor.company_name;
      }
      // For other payments (consultant, adhoc staff, facilitator), use beneficiary name from items if available
      else {
        // the person being paid (payment_to on each item), not the person who raised the request
        const pr: any = paymentRequest;
        const items: any[] = Array.isArray(pr.payment_items) ? pr.payment_items : Array.isArray(pr.items) ? pr.items : [];
        const names = [...new Set(items.map((it: any) => it?.payment_to || it?.recipient).filter(Boolean))] as string[];
        if (names.length === 1) payeeName = names[0];
        else if (names.length > 1) payeeName = `${names[0]} and ${names.length - 1} other payee${names.length > 2 ? "s" : ""}`;
      }

      if (!hasCharge && !data.fco) {
        form.setError("fco", { message: "Choose the FCO this payment is charged to" });
        return;
      }
      if (data.confirm_not_duplicate && !String(data.duplicate_reason || "").trim()) {
        form.setError("duplicate_reason", { message: "Say why this is not a duplicate" });
        return;
      }

      const methodProblem = paymentMethodProblem(data.payment_method, grossAmount);
      if (methodProblem) {
        form.setError("payment_method", { message: methodProblem });
        return;
      }

      const isAdvance = !!(paymentRequest as any)?.is_subaward_advance;
      if (!isAdvance && !data.chart_account_id) {
        form.setError("chart_account_id", { message: "Chart of account is required" });
        return;
      }
      // Create Payment Voucher (starts as DRAFT and goes through approval)
      await createPaymentVoucher({
        payment_request_id: paymentRequest.id,
        // issued today; finance pays it through the bank and then marks it PAID
        payment_date: localISODate(),
        payment_method: data.payment_method as any,
        bank_account_id: data.bank_account_id,
        chart_account_id: data.chart_account_id || undefined,

        // Amounts
        gross_amount: grossAmount,
        total_wht: amounts.wht,
        total_vat: amounts.vat,
        total_paye: amounts.paye,
        total_pension: amounts.pension,
        total_nhis: amounts.nhis,
        total_stamp_duty: amounts.stamp,
        net_amount: netAmount,

        // Payee information
        payee_name: payeeName,
        payee_bank: paymentRequest.beneficiary_bank_name,
        payee_account_number: paymentRequest.beneficiary_account_number,
        payment_description: paymentRequest.payment_reason,

        // Optional fields
        project_id: paymentRequest.project?.id,
        budget_line_id: paymentRequest.budget_line?.id,
        fco: data.fco || undefined,
        allow_duplicate: Boolean(data.confirm_not_duplicate),
        duplicate_reason: data.duplicate_reason || undefined,
        notes: data.notes || '',
      } as any);

      toast.success("Payment Voucher created successfully! You can now print it and make payment externally.");
    } catch (error: any) {
      toast.error(error.message || "Failed to create Payment Voucher");
    }
  };

  // Get selected bank account
  const selectedBankAccount = bankAccounts.find(
    (acc) => acc.id === form.watch("bank_account_id")
  );

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-1.5">Create Payment Voucher <InfoTip label="Payment voucher" content={financeFormHelp.paymentVoucher} /></DialogTitle>
          <DialogDescription>
            Create a payment voucher for {paymentRequest.payment_reason}. The voucher will be issued and ready for printing/external payment.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Payment Request Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Payment Request Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Payment Type</p>
                    <Badge variant="outline">{paymentRequest.payment_type}</Badge>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Requested By</p>
                    <p className="font-medium">{requesterName || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Request Date</p>
                    <p className="font-medium">
                      {new Date(paymentRequest.payment_date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Items Count</p>
                    <p className="font-medium">{paymentRequest.items_count}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t">
                <div className="flex items-start gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground mt-1" />
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Payment Reason</p>
                    <p className="font-medium">{paymentRequest.payment_reason}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-between font-semibold text-lg pt-2 border-t">
                <span>Total Amount:</span>
                <span className="text-green-600">
                  ₦{((paymentRequest.total_amount && paymentRequest.total_amount > 0) ? paymentRequest.total_amount : (paymentRequest.gross_amount || 0)).toLocaleString()}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Tax Calculation Summary */}
          {amounts.gross > 0 && (
            <Card className="border-blue-200 bg-blue-50/30">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Tax Calculation Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Gross Amount (Before Tax):</span>
                    <span className="font-medium">
                      ₦{amounts.gross.toLocaleString()}
                    </span>
                  </div>

                  {amounts.wht > 0 && (
                    <div className="flex justify-between text-sm pl-4 border-l-2 border-orange-300">
                      <span className="text-muted-foreground">Less: Withholding Tax (WHT)</span>
                      <span className="font-medium text-orange-600">-₦{amounts.wht.toLocaleString()}</span>
                    </div>
                  )}

                  {amounts.stamp > 0 && (
                    <div className="flex justify-between text-sm pl-4 border-l-2 border-orange-300">
                      <span className="text-muted-foreground">Less: Stamp Duty</span>
                      <span className="font-medium text-orange-600">-₦{amounts.stamp.toLocaleString()}</span>
                    </div>
                  )}

                  {amounts.pension > 0 && (
                    <div className="flex justify-between text-sm pl-4 border-l-2 border-orange-300">
                      <span className="text-muted-foreground">Less: Pension</span>
                      <span className="font-medium text-orange-600">-₦{amounts.pension.toLocaleString()}</span>
                    </div>
                  )}

                  {amounts.nhis > 0 && (
                    <div className="flex justify-between text-sm pl-4 border-l-2 border-orange-300">
                      <span className="text-muted-foreground">Less: NHIS</span>
                      <span className="font-medium text-orange-600">-₦{amounts.nhis.toLocaleString()}</span>
                    </div>
                  )}

                  {amounts.vat > 0 && (
                    <div className="flex justify-between text-sm pl-4 border-l-2 border-orange-300">
                      <span className="text-muted-foreground">Less: VAT</span>
                      <span className="font-medium text-orange-600">-₦{amounts.vat.toLocaleString()}</span>
                    </div>
                  )}

                  {amounts.paye > 0 && (
                    <div className="flex justify-between text-sm pl-4 border-l-2 border-orange-300">
                      <span className="text-muted-foreground">Less: PAYE</span>
                      <span className="font-medium text-orange-600">-₦{amounts.paye.toLocaleString()}</span>
                    </div>
                  )}

                  <div className="flex justify-between font-semibold text-base pt-2 border-t-2 border-blue-300">
                    <span className="text-blue-700">Net Amount to Pay:</span>
                    <span className="text-blue-700">
                      ₦{amounts.net.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-muted-foreground bg-blue-100 p-2 rounded-md">
                  Tax withholdings will be automatically recorded and included in the next tax remittance cycle.
                </div>
              </CardContent>
            </Card>
          )}

          {/* Project & Fund Allocation */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Project & Fund Allocation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Project</p>
                  {(paymentRequest as any).charged_to?.project ? (
                    <div>
                      <p className="font-medium">{(paymentRequest as any).charged_to.project.project_id}</p>
                      <p className="text-xs text-muted-foreground">{(paymentRequest as any).charged_to.project.title}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-orange-600">Not assigned</p>
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">FCO (charge code)</p>
                  {(paymentRequest as any).charged_to?.fco ? (
                    <Badge variant="secondary">{(paymentRequest as any).charged_to.fco.code}</Badge>
                  ) : (
                    <p className="text-sm text-orange-600">Not assigned</p>
                  )}
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Budget Line</p>
                {(paymentRequest as any).charged_to?.budget_line ? (
                  <div>
                    <p className="font-medium text-sm">{(paymentRequest as any).charged_to.budget_line.code}</p>
                    <p className="text-xs text-muted-foreground">{(paymentRequest as any).charged_to.budget_line.name}</p>
                  </div>
                ) : (
                  <p className="text-sm text-orange-600">Not assigned</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Payment Items */}
          {paymentRequest.items && paymentRequest.items.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Payment Items</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentRequest.items.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{item.description}</p>
                            {item.recipient && (
                              <p className="text-xs text-muted-foreground">
                                To: {item.recipient}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          ₦{item.amount.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {/* Payment Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> This creates a Payment Voucher (PV) as a draft for approval.
                  Once it is approved and issued, print it and make the payment through your bank, then
                  mark the PV as PAID.
                </p>
              </div>

              <FormField
                control={form.control}
                name="bank_account_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bank Account *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select bank account to pay from" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {bankAccounts.length === 0 ? (
                          <SelectItem value="none" disabled>
                            No bank accounts available
                          </SelectItem>
                        ) : (
                          bankAccounts.map((account: any) => (
                            <SelectItem key={account.id} value={account.id}>
                              {bankLabel(account)}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Select the bank account to debit for this payment
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="payment_method"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment method *</FormLabel>
                    <PaymentMethodSelect value={field.value} onChange={field.onChange} amount={amounts.gross} />
                    <FormMessage />
                  </FormItem>
                )}
              />

              {(paymentRequest as any)?.is_subaward_advance ? (
                <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
                  An advance to a sub-recipient: it is charged to Subawards Advances, not to an expense. The
                  sub-recipient&apos;s financial reports account for it later.
                </div>
              ) : (
              <FormField
                control={form.control}
                name="chart_account_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Chart of Account (Expense Type) *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select expense account" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {chartAccounts.length === 0 ? (
                          <SelectItem value="none" disabled>
                            No expense accounts available
                          </SelectItem>
                        ) : (
                          chartAccounts.map((account: any) => (
                            <SelectItem key={account.id} value={account.id}>
                              {account.account_code} - {account.account_name}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Select the expense account to allocate this payment to
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              )}

              <FormField
                control={form.control}
                name="fco"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>FCO (charge code){hasCharge ? "" : " *"}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={hasCharge ? "From the request's project" : "Select the FCO to charge"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {fcos.map((f: any) => (
                          <SelectItem key={f.id} value={f.code || f.name}>
                            {f.code || f.name}{f.name && f.code && f.name !== f.code ? ` - ${f.name}` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      The payment is booked to this FCO's project, so it shows in that award's ledger and donor report.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {duplicates.length > 0 && (
                <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800 space-y-2">
                  <p className="font-semibold">Possible duplicate payment</p>
                  <p>Other payment requests ask for the same amount for the same reason:</p>
                  <ul className="list-disc pl-5">
                    {duplicates.map((d: any) => (
                      <li key={d.id}>
                        {d.payment_reason} - ₦{Number(d.amount || 0).toLocaleString()} ({d.status})
                      </li>
                    ))}
                  </ul>
                  <FormField
                    control={form.control}
                    name="confirm_not_duplicate"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-2 space-y-0">
                        <FormControl>
                          <input type="checkbox" checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} />
                        </FormControl>
                        <FormLabel className="font-normal">This is a separate, genuine payment</FormLabel>
                      </FormItem>
                    )}
                  />
                  {confirmNotDuplicate && (
                    <FormField
                      control={form.control}
                      name="duplicate_reason"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Why it is not a duplicate *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. second instalment approved by the MD on ..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              )}

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Any additional notes about this payment"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isLoading}
                >
                  {isLoading ? "Creating PV..." : "Create Payment Voucher"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
