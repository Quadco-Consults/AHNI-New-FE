"use client";

import { useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Printer, Download, AlertCircle } from "lucide-react";
import {
  useGetPayslip,
  PayslipData,
} from "@/features/hr/controllers/payslipController";
import { toast } from "sonner";
import {
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  docMoney,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
import { TaxBreakdownPanel, fmtPayDate } from "@/features/hr/components/employee-benefits/Payroll/PayrollPolicy";

interface PayslipViewerProps {
  open: boolean;
  onClose: () => void;
  payrollRecordId: string;
}

export default function PayslipViewer({
  open,
  onClose,
  payrollRecordId,
}: PayslipViewerProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const { data: payslipResponse, isLoading, error } = useGetPayslip(payrollRecordId, open);
  const payslip: PayslipData | undefined = payslipResponse?.data;

  const handlePrint = () => {
    if (printRef.current) {
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Payslip - ${payslip?.employee_name || ""}</title>
              ${Array.from(document.querySelectorAll('link[rel="stylesheet"], style')).map((n) => n.outerHTML).join("")}
              <style>
                body { margin: 0; background: #fff; }
                @page { size: A4; margin: 12mm; }
              </style>
            </head>
            <body>
              ${printRef.current.innerHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
          printWindow.close();
        }, 250);
      }
    }
  };

  const handleDownloadPDF = () => {
    handlePrint();
    toast.success("Opening print dialog - Save as PDF to download");
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Employee Payslip</DialogTitle>
            {payslip && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handlePrint}
                  className="flex items-center gap-2"
                >
                  <Printer className="h-4 w-4" />
                  Print
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDownloadPDF}
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </Button>
              </div>
            )}
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
              <p className="text-lg font-semibold">Failed to load payslip</p>
              <p className="text-sm text-muted-foreground">
                {error instanceof Error ? error.message : "Unknown error"}
              </p>
            </div>
          </div>
        ) : payslip ? (
          <div ref={printRef}>
           <DocumentPage>
            <DocumentHeader
              title="Employee Payslip"
              subtitle={`Period: ${payslip.payroll_period}`}
              reference={payslip.employee_number}
              referenceLabel="Employee No"
            />

            <DocFields
              rows={[
                ["Employee Name", payslip.employee_name],
                ["Employee Number", payslip.employee_number],
                ["Position", payslip.position],
                ["Pay Group", payslip.paygroup],
                ["Grade", payslip.job_grade],
                ["Period", payslip.period_display],
                ...(payslip.pay_date ? ([["Pay Date", fmtPayDate(payslip.pay_date)]] as [string, string][]) : []),
                ["Employer", payslip.company_name],
              ]}
            />

            {payslip.bank_details && (
              <DocSection title="Bank Account Details">
                <DocFields
                  columns={1}
                  rows={[
                    ["Bank", payslip.bank_details.bank_name],
                    ["Account Number", payslip.bank_details.account_number],
                    ["Account Name", payslip.bank_details.account_name],
                  ]}
                />
              </DocSection>
            )}

            {payslip.pension_details && (
              <DocSection title="Pension Fund Details">
                <DocFields
                  columns={1}
                  rows={[
                    ["PFA", payslip.pension_details.pfa_name],
                    ["RSA Number", payslip.pension_details.rsa_number],
                    ["PFC Account", payslip.pension_details.pfc_account_number],
                  ]}
                />
              </DocSection>
            )}

            <DocSection title="Pay Items">
              <table className={docTable}>
                <thead>
                  <tr><th className={docTh}>S/N</th><th className={docTh}>Description</th><th className={docThRight}>Total Amount</th><th className={docThRight}>Arrears</th><th className={docThRight}>Current</th><th className={docThRight}>Year to Date</th></tr>
                </thead>
                <tbody>
                  {payslip.pay_items.map((item) => (
                    <tr key={item.s_n}>
                      <td className={docTd}>{item.s_n}</td>
                      <td className={docTd}>{item.name}</td>
                      <td className={docTdRight}>{docMoney(item.total_amount)}</td><td className={docTdRight}>{docMoney(item.arrears)}</td><td className={docTdRight}>{docMoney(item.current)}</td><td className={docTdRight}>{docMoney(item.year_to_date)}</td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td colSpan={2} className={docTd}>GROSS PAY</td>
                    <td className={docTdRight}>{docMoney(payslip.gross_pay.total_amount)}</td><td className={docTdRight}>{docMoney(payslip.gross_pay.arrears)}</td><td className={docTdRight}>{docMoney(payslip.gross_pay.current)}</td><td className={docTdRight}>{docMoney(payslip.gross_pay.year_to_date)}</td>
                  </tr>
                </tbody>
              </table>
            </DocSection>
            <DocSection title="Deductions">
              <table className={docTable}>
                <thead>
                  <tr><th className={docTh}>S/N</th><th className={docTh}>Description</th><th className={docThRight}>Total Amount</th><th className={docThRight}>Arrears</th><th className={docThRight}>Current</th><th className={docThRight}>Year to Date</th></tr>
                </thead>
                <tbody>
                  {payslip.deduction_items.map((item) => (
                    <tr key={item.s_n}>
                      <td className={docTd}>{item.s_n}</td>
                      <td className={docTd}>{item.name}</td>
                      <td className={docTdRight}>{docMoney(item.total_amount)}</td><td className={docTdRight}>{docMoney(item.arrears)}</td><td className={docTdRight}>{docMoney(item.current)}</td><td className={docTdRight}>{docMoney(item.year_to_date)}</td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td colSpan={2} className={docTd}>TOTAL DEDUCTIONS</td>
                    <td className={docTdRight}>{docMoney(payslip.total_deductions.total_amount)}</td><td className={docTdRight}>{docMoney(payslip.total_deductions.arrears)}</td><td className={docTdRight}>{docMoney(payslip.total_deductions.current)}</td><td className={docTdRight}>{docMoney(payslip.total_deductions.year_to_date)}</td>
                  </tr>
                </tbody>
              </table>
            </DocSection>

            <DocSection title="Net Pay">
              <table className={docTable}>
                <thead>
                  <tr>
                    <th className={docThRight}>Total Amount</th>
                    <th className={docThRight}>Arrears</th>
                    <th className={docThRight}>Current</th>
                    <th className={docThRight}>Year to Date</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="font-bold">
                    <td className={docTdRight}>{docMoney(payslip.net_pay.total_amount)}</td>
                    <td className={docTdRight}>{docMoney(payslip.net_pay.arrears)}</td>
                    <td className={docTdRight}>{docMoney(payslip.net_pay.current)}</td>
                    <td className={docTdRight}>{docMoney(payslip.net_pay.year_to_date)}</td>
                  </tr>
                </tbody>
              </table>
            </DocSection>

            <DocSection title="Employer and Statutory Remittances">
              <table className={docTable}>
                <thead>
                  <tr><th className={docTh}>S/N</th><th className={docTh}>Description</th><th className={docThRight}>Employer Remittance</th><th className={docThRight}>Employee Remittance</th><th className={docThRight}>Total Remittance</th><th className={docThRight}>Employer YTD</th></tr>
                </thead>
                <tbody>
                  {payslip.employer_remittances.map((item) => (
                    <tr key={item.s_n}>
                      <td className={docTd}>{item.s_n}</td>
                      <td className={docTd}>{item.name}</td>
                      <td className={docTdRight}>{docMoney(item.employer_remittance)}</td><td className={docTdRight}>{docMoney(item.employee_remittance)}</td><td className={docTdRight}>{docMoney(item.total_remittance)}</td><td className={docTdRight}>{docMoney(item.employer_year_to_date)}</td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td colSpan={2} className={docTd}>TOTAL REMITTANCES</td>
                    <td className={docTdRight}>{docMoney(payslip.total_remittances.employer_remittance)}</td><td className={docTdRight}>{docMoney(payslip.total_remittances.employee_remittance)}</td><td className={docTdRight}>{docMoney(payslip.total_remittances.total_remittance)}</td><td className={docTdRight}>{docMoney(payslip.total_remittances.employer_year_to_date)}</td>
                  </tr>
                </tbody>
              </table>
            </DocSection>

            {/* How PAYE was worked out (Manual 5.3.4) */}
            {payslip.tax_breakdown && Object.keys(payslip.tax_breakdown).length > 0 && (
              <div className="mt-4">
                <TaxBreakdownPanel
                  breakdown={payslip.tax_breakdown}
                  monthlyTax={payslip.deduction_items.find((d) => d.name === "TAX")?.current}
                />
              </div>
            )}

            <DocumentFooter
              note={<>This is a computer-generated payslip and does not require a signature. Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511 | Email: info@ahnigeria.org.ng</>}
            />
           </DocumentPage>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
