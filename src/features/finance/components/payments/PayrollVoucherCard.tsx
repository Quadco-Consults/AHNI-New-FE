"use client";

/** The payroll batch's payment voucher: its number and status, or a button to prepare it. */
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status-pill";
import { payrollPayBlockedReason, usePayrollVouchers } from "@/features/finance/controllers/payrollPaymentController";
import PreparePayrollVoucherDialog from "./PreparePayrollVoucherDialog";

export default function PayrollVoucherCard({ payroll }: { payroll: any }) {
  const { data: byMonth = {}, refetch } = usePayrollVouchers();
  const [open, setOpen] = useState(false);
  if (!payroll) return null;
  const pv = byMonth[payroll.month] ?? payroll.payment_voucher;
  const live = pv && pv.status !== "CANCELLED";
  const blocked = payroll.status === "paid" ? null : payrollPayBlockedReason(pv);

  return (
    <div className="rounded-lg border p-4 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold">Payment voucher</p>
          {live ? (
            <div className="mt-1 flex items-center gap-2 text-sm">
              <Link href={`/dashboard/finance/payment-vouchers/${pv.id}`} className="font-mono underline">{pv.pv_number}</Link>
              <StatusPill
                label={pv.status_display || pv.status}
                tone={pv.status === "APPROVED" || pv.status === "ISSUED" ? "green" : pv.status === "PAID" ? "blue" : "amber"}
              />
            </div>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">No voucher prepared yet.</p>
          )}
          {blocked && <p className="mt-1 text-xs text-muted-foreground">{blocked}</p>}
        </div>
        {!live && payroll.status === "approved" && (
          <Button size="sm" onClick={() => setOpen(true)}>Prepare payment voucher</Button>
        )}
      </div>
      <PreparePayrollVoucherDialog open={open} payroll={payroll} onClose={() => setOpen(false)} onPrepared={() => refetch()} />
    </div>
  );
}
