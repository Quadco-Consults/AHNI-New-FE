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
import { AHNI_ADDRESS, AHNI_NAME } from "@/components/documents/DocumentShell";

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

      {/* AHNi Payment Request Form (as in Finance Templates: "Payment Request Form_ HQ") */}
      {(() => {
        const pr: any = paymentRequest;
        const items: any[] = pr.payment_items || [];
        const many = items.length > 1;
        const first = items[0] || {};
        const total = Number(pr.gross_amount || pr.total_amount || 0);
        const deductions = items.reduce((t, it) => t + Number(it.wht_deduction || 0) + Number(it.pension_deduction || 0) + Number(it.nhis_deduction || 0) + Number(it.loan_deduction || 0) + Number(it.stamp_duty || 0) + Number(it.other_deductions || 0), 0);
        const ordinal = (v?: string | null): React.ReactNode => {
          if (!v) return "";
          const d = new Date(v.length === 10 ? `${v}T12:00:00` : v);
          const n = d.getDate();
          const suf = n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th";
          return <>{n}<sup>{suf}</sup> {format(d, "MMMM yyyy")}</>;
        };
        // "Eleven million naira only" -> "Eleven Million Naira Only", as written on AHNi's form
        const titleCase = (t?: string) => (t || "").replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\bAnd\b/g, "and");
        const short = (v?: string | null) => (v ? format(new Date(v.length === 10 ? `${v}T12:00:00` : v), "dd.MM.yyyy") : "");
        const payTo = many ? `${first.payment_to} & ${items.length - 1} Other${items.length > 2 ? "s" : ""}` : first.payment_to || pr.vendor_name || "";
        const tin = many ? "See Attached" : first.tax_identification_number || first.company_tax_id || "";
        const signatories: any[] = pr.signatories || [];
        const Box = ({ children, tall }: { children: React.ReactNode; tall?: boolean }) => (
          <div className={`border border-black px-2 py-1 font-bold ${tall ? "min-h-[64px]" : "min-h-[30px]"}`}>{children}</div>
        );
        return (
          <>
            <div className='mx-auto max-w-[780px] bg-white px-10 py-8 text-[15px] text-black print:max-w-full print:px-6 print:py-4' style={{ fontFamily: '"Times New Roman", Times, serif' }}>
              <img src={(logoPng as any).src || logoPng} alt='AHNi' width={150} />
              <p className='mt-2 text-[13px] font-bold'>{AHNI_NAME}</p>
              <p className='text-[12px]'>{AHNI_ADDRESS}</p>

              <div className='mt-6 grid grid-cols-2 font-bold'>
                <p>Payment Request Form</p>
                <div className='space-y-3'>
                  <p>FCO: {pr.fco_code || ""}</p>
                  <p>Budget Line: {pr.budget_line_name || "see memo"}</p>
                </div>
              </div>

              {!["APPROVED", "PAID"].includes(String(pr.status)) && (
                <p className='mt-4 border border-red-700 px-2 py-1 text-center text-sm font-bold uppercase tracking-wide text-red-700'>
                  Awaiting approval - not valid for payment
                </p>
              )}

              <p className='mt-8 font-bold'>Date: {ordinal(pr.payment_date)}</p>

              <div className='mt-3 grid grid-cols-[220px_1fr] items-start gap-x-2 gap-y-3 font-bold'>
                <p className='pt-1'>Pay To:</p><Box>{payTo}</Box>
                <p className='pt-1'>Amount in Figure:</p><Box>NGN {total.toLocaleString("en-NG", { minimumFractionDigits: 2 })}</Box>
                <p className='pt-1'>Amount in Words:</p><Box>{first.amount_in_words && !many ? titleCase(first.amount_in_words) : ""}</Box>
                <p className='pt-4'>Reason for Payment:</p><Box tall>{pr.payment_reason}</Box>
                <p className='pt-1'>TIN NO:</p><Box>{tin}</Box>
              </div>

              <div className='mt-3 grid grid-cols-[1fr_auto_1fr] items-start gap-3 font-bold'>
                <Box>No: {many ? "See Attached" : first.account_number || ""}</Box>
                <p className='pt-1'>Bank Details</p>
                <Box>Bank: {many ? "See Attached" : first.bank_name || ""}</Box>
              </div>

              <table className='mt-4 w-[88%] border-collapse border border-black'>
                <tbody>
                  {signatories.map((sg) => (
                    <tr key={sg.letter} className='border border-black'>
                      <td className='w-6 border-r border-black text-center align-middle'>{sg.letter}</td>
                      <td className='space-y-3 px-2 py-2'>
                        <p className='font-bold italic'>{sg.label}: {sg.position || ""}</p>
                        <p className='flex flex-wrap gap-x-10'>
                          <span>Name: <span className='underline'>{sg.name || " ".repeat(24)}</span></span>
                          <span>Sign: {sg.done ? <span className='text-sm italic text-gray-600'>approved in AHNi ERP</span> : "______________________"}</span>
                        </p>
                        <p>Date: <span className='underline'>{sg.date ? short(sg.date) : " ".repeat(20)}</span></p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <p className='mt-6 text-[11px] text-gray-500'>
                {pr.status ? `Status: ${String(pr.status).charAt(0) + String(pr.status).slice(1).toLowerCase()}. ` : ""}
                Generated from AHNi ERP on {format(new Date(), "dd MMMM yyyy")}.
              </p>
            </div>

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
