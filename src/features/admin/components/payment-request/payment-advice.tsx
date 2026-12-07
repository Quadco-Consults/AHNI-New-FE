"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useGetSinglePaymentRequestQuery } from "@/features/admin/controllers/paymentRequestController";
import { LoadingSpinner } from "@/components/Loading";
import logoPng from "assets/imgs/logo.png";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { PrinterIcon, DownloadIcon, ArrowLeftIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import PaymentRequestDocumentViewer from "./DocumentViewer";
import AhniPaymentRequestForm from "./AhniPaymentRequestForm";
import { numberToWords } from "@/utils/numberToWords";

export default function PaymentAdvice() {
  const { id } = useParams() as { id: string };
  const router = useRouter();

  const { data, isLoading } = useGetSinglePaymentRequestQuery(id || "", !!id);

  // Format currency
  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(num);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // Trigger print which allows user to save as PDF
    window.print();
  };

  if (isLoading) {
    return (
      <div className='bg-white p-8 flex justify-center items-center min-h-screen'>
        <LoadingSpinner />
      </div>
    );
  }

  if (!data?.data) {
    return (
      <div className='bg-white p-8 flex justify-center items-center min-h-screen'>
        <div className="text-red-500">Error loading payment request data</div>
      </div>
    );
  }

  const paymentRequest = data.data;

  return (
    <div className='bg-white p-6 max-w-7xl mx-auto print:p-0 print:max-w-full'>
      {/* Action Buttons - Hidden on Print */}
      <div className='mx-auto mb-6 flex max-w-[780px] items-center justify-between print:hidden'>
        <Button
          variant="outline"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          Back
        </Button>

        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={handlePrint}
            className="flex items-center gap-2"
          >
            <PrinterIcon className="w-4 h-4" />
            Print
          </Button>
          <Button
            onClick={handleDownload}
            className="flex items-center gap-2"
          >
            <DownloadIcon className="w-4 h-4" />
            Save as PDF
          </Button>
        </div>
      </div>

      {/* AHNi Payment Request Form (Finance Templates for QUADCO > Payment Request Template.xlsx) */}
      {(() => {
        const pr: any = paymentRequest;
        const items: any[] = pr.payment_items || [];
        const many = items.length > 1;
        const first = items[0] || {};
        const total = Number(pr.gross_amount || pr.total_amount || 0);
        const deductions = items.reduce((t, it) => t + Number(it.wht_deduction || 0) + Number(it.pension_deduction || 0) + Number(it.nhis_deduction || 0) + Number(it.loan_deduction || 0) + Number(it.stamp_duty || 0) + Number(it.other_deductions || 0), 0);
        const short = (v?: string | null) => (v ? format(new Date(v.length === 10 ? `${v}T12:00:00` : v), "dd.MM.yyyy") : "");
        const payTo = many ? `${first.payment_to} & ${items.length - 1} Other${items.length > 2 ? "s" : ""}` : first.payment_to || pr.vendor_name || "";
        const tin = many ? "See Attached" : first.tax_identification_number || first.company_tax_id || "";
        // the stored words belong to the single payee's line; for a bulk request (or if they do not
        // match the total) spell the total out
        const sameAsTotal = Number(first.amount_in_figures || 0) === total;
        const words = !many && first.amount_in_words && sameAsTotal ? first.amount_in_words : total ? numberToWords(total) : "";
        // "Eleven million naira only" -> "Eleven Million Naira Only", as written on AHNi's form
        const titleCase = (t?: string) => (t || "").replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\bAnd\b/g, "and");
        // the sheet prints these titles after the label when the ERP has no position for the signer
        const formTitles: Record<string, string> = { C: "Director - Finance", D: "Managing Director" };
        const signatories: any[] = pr.signatories || [];
        return (
          <>
            {!["APPROVED", "PAID"].includes(String(pr.status)) && (
              <p className='mx-auto mb-2 max-w-[832px] border border-red-700 px-2 py-1 text-center text-sm font-bold uppercase tracking-wide text-red-700'>
                Awaiting approval - not valid for payment
              </p>
            )}
            <AhniPaymentRequestForm
              fco={pr.fco_code || ""}
              budgetLine={pr.budget_line_name || "see memo"}
              date={pr.payment_date}
              payTo={payTo}
              amount={total}
              amountInWords={titleCase(words)}
              reason={pr.payment_reason}
              tin={tin}
              bank={many ? "See Attached" : first.bank_name || ""}
              accountNo={many ? "See Attached" : first.account_number || ""}
              signers={signatories.map((sg) => ({
                letter: sg.letter,
                label: sg.label,
                // the sheet names the role only for C and D
                title: ["C", "D"].includes(sg.letter) ? sg.position || formTitles[sg.letter] : "",
                name: sg.name || "",
                date: sg.date,
                done: !!sg.done,
              }))}
            />

            {/* Attachment: what the form refers to as "see attached" */}
            <div className='mx-auto mt-8 max-w-[780px] break-before-page border-t border-gray-300 bg-white px-10 py-8 font-serif text-[14px] text-black print:mt-0 print:max-w-full print:border-0 print:px-6'>
              <p className='font-bold'>Attachment to Payment Request{pr.purchase_order ? ` - Purchase Order ${typeof pr.purchase_order === "string" ? pr.purchase_order : pr.purchase_order?.purchase_order_number}` : ""}</p>
              {pr.vendor_invoice_number && (
                <p className='mt-1'>Supplier invoice: {pr.vendor_invoice_number}{pr.vendor_invoice_date ? ` dated ${short(pr.vendor_invoice_date)}` : ""}</p>
              )}

              <table className='mt-4 w-full border-collapse text-[13px]'>
                <thead>
                  <tr className='border border-black'>
                    {["S/N", "Payee", "Bank", "Account No", "TIN", "Gross (NGN)", "Deductions (NGN)", "Net (NGN)"].map((h) => (
                      <th key={h} className='border border-black px-2 py-1 text-left font-bold'>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, i) => {
                    const ded = Number(it.wht_deduction || 0) + Number(it.pension_deduction || 0) + Number(it.nhis_deduction || 0) + Number(it.loan_deduction || 0) + Number(it.stamp_duty || 0) + Number(it.other_deductions || 0);
                    const gross = Number(it.gross_amount || it.amount_in_figures || 0);
                    return (
                      <tr key={it.id || i}>
                        <td className='border border-black px-2 py-1'>{i + 1}</td>
                        <td className='border border-black px-2 py-1'>{it.payment_to}</td>
                        <td className='border border-black px-2 py-1'>{it.bank_name}</td>
                        <td className='border border-black px-2 py-1 font-mono'>{it.account_number}</td>
                        <td className='border border-black px-2 py-1'>{it.tax_identification_number || it.company_tax_id || ""}</td>
                        <td className='border border-black px-2 py-1 text-right'>{gross.toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                        <td className='border border-black px-2 py-1 text-right'>{ded ? ded.toLocaleString("en-NG", { minimumFractionDigits: 2 }) : "-"}</td>
                        <td className='border border-black px-2 py-1 text-right'>{(Number(it.net_amount) || gross - ded).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                      </tr>
                    );
                  })}
                  <tr className='font-bold'>
                    <td colSpan={5} className='border border-black px-2 py-1 text-right'>Total</td>
                    <td className='border border-black px-2 py-1 text-right'>{total.toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                    <td className='border border-black px-2 py-1 text-right'>{deductions ? deductions.toLocaleString("en-NG", { minimumFractionDigits: 2 }) : "-"}</td>
                    <td className='border border-black px-2 py-1 text-right'>{(total - deductions).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                  </tr>
                </tbody>
              </table>

              {(pr.documents?.length ?? 0) > 0 && (
                <>
                  <p className='mt-6 font-bold'>Supporting documents</p>
                  <ol className='mt-1 list-decimal pl-6'>
                    {(pr.documents || []).map((d: any) => (
                      <li key={d.id}>{d.title} <span className='text-gray-600'>({d.document_type_display})</span></li>
                    ))}
                  </ol>
                </>
              )}
            </div>

            <PaymentRequestDocumentViewer documents={pr.documents || []} />
          </>
        );
      })()}

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          @page {
            size: A4;
            margin: 0.5cm;
          }

          .print\\:hidden {
            display: none !important;
          }

          .print\\:border {
            border-width: 1px !important;
          }

          .print\\:rounded-none {
            border-radius: 0 !important;
          }

          .print\\:p-0 {
            padding: 0 !important;
          }

          .print\\:max-w-full {
            max-width: 100% !important;
          }
        }
      `}</style>
    </div>
  );
}
