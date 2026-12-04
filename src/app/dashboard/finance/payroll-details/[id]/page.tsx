"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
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
import {
  Calendar,
  Users,
  DollarSign,
  Loader2,
  AlertCircle,
  FileText,
  ArrowLeft,
  Printer,
  Download
} from "lucide-react";
import {
  useGetPayrollDetails,
  formatPayrollMonth,
  formatCurrency,
} from "@/features/finance/controllers/payrollPaymentController";
import PayslipViewer from "@/features/hr/components/payslip/PayslipViewer";
import PayrollVoucherCard from "@/features/finance/components/payments/PayrollVoucherCard";
import { DocFields, DocSection, DocumentFooter, DocumentHeader, DocumentPage, docDate, docMoney, docTable, docTd, docTdRight, docTh, docThRight } from "@/components/documents/DocumentShell";

export default function PayrollDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const payrollId = params.id as string;

  const [selectedPayrollRecordId, setSelectedPayrollRecordId] = useState<string>("");
  const [showPayslipDialog, setShowPayslipDialog] = useState(false);

  const { data: payrollData, isLoading, error } = useGetPayrollDetails(payrollId, !!payrollId);
  const payroll = payrollData?.data;

  const handleViewPayslip = (recordId: string) => {
    setSelectedPayrollRecordId(recordId);
    setShowPayslipDialog(true);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Payroll Details</h1>
            <p className="text-muted-foreground">
              {payroll ? `${formatPayrollMonth(payroll.month)} - ${payroll.total_employees} Employees` : "Loading payroll details..."}
            </p>
          </div>
        </div>

        {payroll && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
            >
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-muted-foreground mx-auto mb-4" />
            <p className="text-sm text-muted-foreground">Loading payroll details...</p>
          </div>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
            <p className="text-lg font-semibold">Failed to load payroll details</p>
            <p className="text-sm text-muted-foreground mt-2">{error.message}</p>
            <Button
              variant="outline"
              onClick={() => router.back()}
              className="mt-4"
            >
              Go Back
            </Button>
          </div>
        </div>
      ) : payroll ? (
        <div className="space-y-6">
          <PayrollVoucherCard payroll={payroll} />

          {/* Payroll summary document (screen and print) */}
          <DocumentPage wide>
            <DocumentHeader
              title="Payroll Summary"
              subtitle={`${formatPayrollMonth(payroll.month)}, ${payroll.total_employees} employee${payroll.total_employees === 1 ? "" : "s"}`}
              date={new Date()}
            />
            <DocFields
              rows={[
                ["Period", formatPayrollMonth(payroll.month)],
                ["Employees", payroll.total_employees],
                ["Status", payroll.status ? String(payroll.status).charAt(0).toUpperCase() + String(payroll.status).slice(1).toLowerCase() : ""],
                ...(payroll.project ? ([["Charged to (project)", payroll.project.project_id]] as [string, string][]) : []),
                ["Gross payment", docMoney(payroll.total_gross_payment, "NGN ")],
                ["Total deductions", docMoney(payroll.total_deductions, "NGN ")],
                [<span key="n" className="font-bold">Net payment</span>, <span key="nv" className="font-bold">{docMoney(payroll.total_net_payment, "NGN ")}</span>],
              ]}
            />

            <DocSection title="Employee records">
              {payroll.total_records > (payroll.records_sample?.length || 0) && (
                <p className="mb-1 text-[13px]">
                  Showing first {payroll.records_sample?.length || 0} of {payroll.total_records} records
                </p>
              )}
              {payroll.records_sample && payroll.records_sample.length > 0 ? (
                <table className={docTable}>
                  <thead>
                    <tr>
                      <th className={docTh}>Employee Number</th>
                      <th className={docTh}>Employee Name</th>
                      <th className={docThRight}>Gross Salary (NGN)</th>
                      <th className={docThRight}>Deductions (NGN)</th>
                      <th className={docThRight}>Net Salary (NGN)</th>
                      <th className={docTh}>Project Allocations</th>
                      <th className={`${docTh} print:hidden`}>Payslip</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payroll.records_sample.map((record: any, index: number) => (
                      <tr key={index}>
                        <td className={docTd}>{record.employee_number || "N/A"}</td>
                        <td className={docTd}>{record.employee_name || "N/A"}</td>
                        <td className={docTdRight}>{docMoney(record.gross_salary)}</td>
                        <td className={docTdRight}>{docMoney(record.total_deductions)}</td>
                        <td className={docTdRight}>{docMoney(record.net_salary)}</td>
                        <td className={docTd}>
                          {record.project_allocations && Array.isArray(record.project_allocations) && record.project_allocations.length > 0
                            ? record.project_allocations.map((a: any) => `${a.project_code}: ${a.percentage}%`).join(", ")
                            : "No allocation"}
                        </td>
                        <td className={`${docTd} print:hidden`}>
                          {record.id && (
                            <button type="button" className="whitespace-nowrap underline" onClick={() => handleViewPayslip(record.id)}>
                              View payslip
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {/* totals, when every record is listed */}
                    {payroll.records_sample.length >= (payroll.total_records || 0) && (
                      <tr className="font-bold">
                        <td colSpan={2} className={`${docTd} text-right`}>Total</td>
                        <td className={docTdRight}>{docMoney(payroll.records_sample.reduce((t: number, r: any) => t + Number(r.gross_salary || 0), 0))}</td>
                        <td className={docTdRight}>{docMoney(payroll.records_sample.reduce((t: number, r: any) => t + Number(r.total_deductions || 0), 0))}</td>
                        <td className={docTdRight}>{docMoney(payroll.records_sample.reduce((t: number, r: any) => t + Number(r.net_salary || 0), 0))}</td>
                        <td className={docTd}></td>
                        <td className={`${docTd} print:hidden`}></td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : (
                <p className="py-6 text-center">No employee records found</p>
              )}
            </DocSection>

            {payroll.payment_date && (
              <DocSection title="Payment information">
                <DocFields
                  rows={[
                    ["Payment date", docDate(payroll.payment_date)],
                    ...(payroll.paid_by ? ([["Paid by", payroll.paid_by]] as [string, string][]) : []),
                    ...(payroll.payment_reference ? ([["Reference", payroll.payment_reference]] as [string, string][]) : []),
                    ...(payroll.bank_account ? ([["Bank account", `${payroll.bank_account.bank_name} - ${payroll.bank_account.account_number}`]] as [string, string][]) : []),
                    ...(payroll.disbursement ? ([["Disbursement", payroll.disbursement.disbursement_number]] as [string, string][]) : []),
                  ]}
                />
              </DocSection>
            )}
            <DocumentFooter />
          </DocumentPage>
        </div>
      ) : null}

      {/* Payslip Viewer Dialog */}
      {selectedPayrollRecordId && (
        <PayslipViewer
          open={showPayslipDialog}
          onClose={() => {
            setShowPayslipDialog(false);
            setSelectedPayrollRecordId("");
          }}
          payrollRecordId={selectedPayrollRecordId}
        />
      )}
    </div>
  );
}
