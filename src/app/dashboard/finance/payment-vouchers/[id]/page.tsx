"use client";

import { use, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Printer,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { useReactToPrint } from "react-to-print";
import SharedCostPanel from "@/features/finance/components/payments/SharedCostPanel";
import DocumentClass from "@/features/finance/components/classes/DocumentClass";
import VoucherWorkflowPanel from "@/features/finance/components/payments/VoucherWorkflowPanel";
import { PaymentRequestDocumentsCard } from "@/features/admin/components/payment-request/SupportingDocuments";
import {
  AmountInWords,
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  SignatureBlock,
  docMoney,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";

import {
  useGetPaymentVoucher,
  getPaymentVoucherStatusColor,
  downloadPaymentVoucherPDF,
} from "@/features/finance/controllers/paymentVoucherController";

// Convert number to words (Naira)
const numberToWords = (num: number): string => {
  if (num === 0) return "Zero Naira Only";

  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const thousands = ["", "Thousand", "Million", "Billion"];

  const convertHundreds = (n: number): string => {
    let str = "";
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + " Hundred ";
      n %= 100;
    }
    if (n >= 10 && n < 20) {
      str += teens[n - 10] + " ";
    } else if (n >= 20 || n < 10) {
      if (n >= 20) {
        str += tens[Math.floor(n / 10)] + " ";
        n %= 10;
      }
      if (n > 0) {
        str += ones[n] + " ";
      }
    }
    return str.trim();
  };

  const integerPart = Math.floor(num);
  const decimalPart = Math.round((num - integerPart) * 100);

  let result = "";
  let thousandCounter = 0;
  let tempNum = integerPart;

  while (tempNum > 0) {
    const chunk = tempNum % 1000;
    if (chunk !== 0) {
      const chunkWords = convertHundreds(chunk);
      result = chunkWords + (thousands[thousandCounter] ? " " + thousands[thousandCounter] : "") + " " + result;
    }
    tempNum = Math.floor(tempNum / 1000);
    thousandCounter++;
  }

  result = result.trim() + " Naira";

  if (decimalPart > 0) {
    result += " and " + convertHundreds(decimalPart) + " Kobo";
  }

  return result.trim() + " Only";
};

export default function PaymentVoucherDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const printRef = useRef<HTMLDivElement>(null);

  // Fetch payment voucher details
  const { data: pvData, isLoading, refetch } = useGetPaymentVoucher(id);
  const pv = pvData as any;

  // Print handler
  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    documentTitle: `Payment-Voucher-${pv?.pv_number}`,
    pageStyle: `
      @page {
        size: A4;
        margin: 15mm 12mm;
      }
      @media print {
        body {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
          font-size: 11px;
        }
        .no-print { display: none !important; }
        table { page-break-inside: avoid; }
      }
    `,
  });

  // Download PDF handler
  const handleDownloadPDF = async () => {
    try {
      toast.loading("Generating PDF...");
      await downloadPaymentVoucherPDF(id, pv?.pv_number);
      toast.success("PDF downloaded successfully!");
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Failed to download PDF. Please try again.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading payment voucher...</p>
        </div>
      </div>
    );
  }

  if (!pv) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h2 className="text-2xl font-bold mb-2">Payment Voucher Not Found</h2>
        <Button onClick={() => router.push("/dashboard/finance/payment-vouchers")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Payment Vouchers
        </Button>
      </div>
    );
  }

  // Get line items or create single line from totals
  // Lines as on the AHNi voucher template: the expense line, then one negative line per deduction.
  // Older vouchers have no saved lines, so build them from the totals.
  const num = (v: any) => (v === null || v === undefined || v === '' ? 0 : Number(v) || 0);
  const fallbackLines = () => {
    const lines: any[] = [{
      fco: pv.fco || pv.project_details?.project_id || '',
      activity_code: pv.activity_code || pv.budget_line_details?.code || '',
      account_code: pv.chart_account_details?.account_code || '',
      description: pv.payment_description || 'Payment',
      amount: num(pv.gross_amount),
      is_deduction: false,
    }];
    const gross = num(pv.gross_amount);
    const ded: [string, string, string][] = [
      ['total_wht', '201030', 'WHT'], ['total_stamp_duty', '201040', 'Stamp Duty'], ['total_pension', '200220', 'Pension'],
      ['total_nhis', '200260', 'NHIS'], ['total_paye', '200230', 'PAYE'], ['total_vat', '201020', 'VAT'],
      ['total_other_deductions', '2100', 'Other deductions'],
    ];
    ded.forEach(([field, code, label]) => {
      const amt = num(pv[field]);
      if (amt > 0) lines.push({
        fco: '', activity_code: '', account_code: code, is_deduction: true, amount: -amt,
        description: field === 'total_wht' && gross > 0 ? `WHT - ${+(amt / gross * 100).toFixed(1)}%` : label,
      });
    });
    // deductions kept only as a total (e.g. payroll vouchers): show them so the voucher closes at the net paid
    const net = num(pv.net_amount);
    const shown = lines.reduce((t, l) => t + num(l.amount), 0);
    if (net > 0 && shown - net > 0.005) lines.push({
      fco: '', activity_code: '', account_code: '', is_deduction: true, amount: -(shown - net), description: 'Less: deductions',
    });
    return lines;
  };
  const lineItems = pv.line_items && pv.line_items.length > 0 ? pv.line_items : fallbackLines();
  // the voucher total and the amount in words are what is paid: gross less deductions
  const voucherTotal = lineItems.reduce((t: number, l: any) => t + num(l.amount), 0) || num(pv.net_amount);

  return (
    <div className="space-y-4 p-4">
      {/* Header - No Print */}
      <div className="flex items-center justify-between no-print print:hidden">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/dashboard/finance/payment-vouchers")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{pv.pv_number}</h1>
            <p className="text-sm text-muted-foreground">Payment Voucher</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadPDF}
          >
            <Download className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
          <Badge variant={getPaymentVoucherStatusColor(pv.status)}>
            {pv.status_display}
          </Badge>
        </div>
      </div>

      <div className="print:hidden">
        <VoucherWorkflowPanel pv={pv} />
<div className="print:hidden rounded-lg border bg-white p-3">
  <DocumentClass document="payment_voucher" id={pv.id} projectId={(pv as any).project}
                 label={(pv as any).charge_class_label} classId={(pv as any).charge_class}
                 onChanged={() => refetch()} />
</div>

        <SharedCostPanel pv={pv} />
      </div>


      {(pv.payment_request || pv.payment_request_id) && (
        <div className="print:hidden">
          <PaymentRequestDocumentsCard
            requestId={String(pv.payment_request_id || pv.payment_request)}
            canAdd={pv.status !== "PAID" && pv.status !== "CANCELLED"}
          />
        </div>
      )}

      {/* Printable Payment Voucher (AHNi "CHECK PAYMENT VOUCHER") */}
      <div ref={printRef}>
        <DocumentPage>
          <DocumentHeader
            title="Check Payment Voucher"
            reference={pv.pv_number}
            referenceLabel="Voucher No"
            date={pv.payment_date}
            dateLabel="Voucher Date"
          />

          <DocFields
            rows={[
              ["Payable to", pv.payee_name],
              ["Currency", pv.currency || "Naira"],
              ["Comments", pv.payment_description || pv.notes || "Payment as per approved request"],
              ["Check no", pv.payment_reference || pv.cheque_number || "-"],
            ]}
          />

          <DocSection title="Charged to">
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={`${docTh} w-24`}>FCO</th>
                  <th className={`${docTh} w-28`}>Activity Code</th>
                  <th className={`${docTh} w-28`}>Account Code</th>
                  <th className={docTh}>Description</th>
                  <th className={`${docThRight} w-36`}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map((item: any, index: number) => (
                  <tr key={index}>
                    <td className={docTd}>{item.fco || (index === 0 ? pv.fco || pv.project_details?.project_id || "" : "")}</td>
                    <td className={docTd}>{item.activity_code || (index === 0 ? pv.activity_code || "" : "")}</td>
                    <td className={docTd}>{item.account_code || ""}</td>
                    <td className={docTd}>{item.description}</td>
                    <td className={docTdRight}>
                      {item.amount < 0 || item.is_deduction ? `(${docMoney(Math.abs(item.amount))})` : docMoney(item.amount)}
                    </td>
                  </tr>
                ))}
                <tr className="font-bold">
                  <td className={`${docTd} text-right`} colSpan={4}>Total</td>
                  <td className={docTdRight}>{docMoney(voucherTotal)}</td>
                </tr>
              </tbody>
            </table>
            <AmountInWords>{numberToWords(voucherTotal)}</AmountInWords>
          </DocSection>

          <SignatureBlock
            signatories={[
              { label: "Prepared by", name: pv.prepared_by_details?.name, position: pv.prepared_by_details?.designation || "", date: pv.prepared_date, done: !!pv.prepared_date },
              { label: "Reviewed by", name: pv.reviewed_by_details?.name, position: pv.reviewed_by_details?.designation || "", date: pv.reviewed_date, done: !!pv.reviewed_date },
              { label: "Authorised by", name: pv.authorised_by_details?.name, position: pv.authorised_by_details?.designation || "", date: pv.authorised_date, done: !!pv.authorised_date },
              { label: "Approved by", name: pv.approved_by_details?.name, position: pv.approved_by_details?.designation || "", date: pv.approved_date, done: !!pv.approved_date },
            ]}
          />

          <DocumentFooter note={pv.status_display ? `Status: ${pv.status_display}.` : undefined} />
        </DocumentPage>
      </div>
    </div>
  );
}
