"use client";

import logoPng from "@/assets/svgs/logo-bg.svg";
import { useParams } from "next/navigation";
import Link from "next/link";
import { formatDate } from "date-fns";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useGetSinglePurchaseOrder } from "@/features/procurement/controllers";
import Image from "next/image";
import { toast } from "sonner";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { toWords } from "number-to-words";
import { CheckCircle2, Download, ArrowLeft, User, FileText, List, File, Info } from 'lucide-react';
import { Icon } from "@iconify/react";
import PurchaseOrderCompliancePanel from "@/features/procurement/components/compliance/purchase-order/PurchaseOrderCompliancePanel";
import DocumentClass from "@/features/finance/components/classes/DocumentClass";

/**
 * The purchase order document. Staff pages fetch it themselves; the vendor portal passes the
 * order in (poData, same shape as the staff API) and its own back link.
 */
const KEY_TERMS = [
  "Payment, less withholding tax, is made by bank transfer within 10 working days of AHNi's acceptance of the goods and receipt of the supplier's invoice.",
  "All items are subject to inspection and acceptance by AHNi before payment.",
  "This order is valid for 60 days from issue (see 'Valid until') unless extended in writing by AHNi.",
  "Late delivery attracts liquidated damages of 1% of the contract sum for each 5 working days of delay, deducted from payment.",
  "Any change to the scope must be agreed in writing and signed by both parties.",
  "The supplier may not publicise its relationship with AHNi or use AHNi's name, logo or seal.",
  "AHNi does not do business with any person or entity involved in fraud, corruption, terrorism, child abuse or human trafficking.",
];

const Order = ({
  poData,
  backHref = "/dashboard/procurement/purchase-order",
  backLabel = "Back to List",
  termsHref,
}: { poData?: any; backHref?: string; backLabel?: string; termsHref?: string } = {}) => {
  const params = useParams();
  const [grandTotal, setGrandTotal] = useState("");
  const purchaseOrderId = params?.id as string;
  const { data: fetched } = useGetSinglePurchaseOrder(purchaseOrderId, !poData);
  const data = poData ?? fetched;
  const po = data?.data;
  const fmt = (v?: string | null) => (v ? formatDate(v, "dd MMM yyyy") : "-");
  const money = (v: unknown) => Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Download PDF function - Client-side generation
  const handleDownloadPDF = async () => {
    try {
      toast.info('Generating PDF...');

      const element = document.getElementById('purchase-order-content');
      if (!element) {
        toast.error('Purchase order content not found');
        return;
      }

      const actionButtons = document.querySelector('.action-buttons') as HTMLElement;
      const originalDisplay = actionButtons?.style.display;
      if (actionButtons) {
        actionButtons.style.display = 'none';
      }

      await new Promise(resolve => setTimeout(resolve, 100));

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      if (actionButtons) {
        actionButtons.style.display = originalDisplay || '';
      }

      if (!canvas || canvas.width === 0 || canvas.height === 0) {
        toast.error('Failed to capture content for PDF');
        return;
      }

      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pageHeight = 297;

      if (imgHeight <= pageHeight) {
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
      } else {
        let sourceHeight = canvas.height;
        let position = 0;
        let pageNumber = 1;

        while (sourceHeight > 0) {
          const pageCanvas = document.createElement('canvas');
          const pageContext = pageCanvas.getContext('2d');

          pageCanvas.width = canvas.width;
          pageCanvas.height = Math.min(canvas.height * pageHeight / imgHeight, sourceHeight);

          if (pageContext) {
            pageContext.drawImage(
              canvas,
              0, position,
              canvas.width, pageCanvas.height,
              0, 0,
              pageCanvas.width, pageCanvas.height
            );

            const pageImgData = pageCanvas.toDataURL('image/jpeg', 0.95);

            if (pageNumber > 1) {
              pdf.addPage();
            }

            pdf.addImage(pageImgData, 'JPEG', 0, 0, imgWidth, pageHeight);
          }

          sourceHeight -= pageCanvas.height;
          position += pageCanvas.height;
          pageNumber++;
        }
      }

      const poNumber = data?.data?.purchase_order_number || purchaseOrderId;
      const fileName = `PO-${poNumber.replace(/[^a-zA-Z0-9]/g, '-')}.pdf`;

      pdf.save(fileName);

      toast.success('PDF downloaded successfully');
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF. Please try again.');
    }
  };

  const totalCost = data?.data?.purchase_order_items?.reduce(
    (sum: number, item: any) => sum + parseFloat(item.total_price || '0'),
    0
  ) || 0;

  useEffect(() => {
    if (data?.data?.purchase_order_items) {
      const grandTotalNum = data?.data?.purchase_order_items?.reduce(
        (sum: number, item: any) => sum + parseFloat(item.total_price || '0'),
        0
      ) || 0;
      const grandTotalWords =
        toWords(grandTotalNum)?.toUpperCase() + " NAIRA ONLY";
      setGrandTotal(grandTotalWords);
    }
  }, [data]);

  return (
    <section className='min-h-screen bg-gray-50 p-4 print:p-0 print:max-w-full print:min-h-0 print:bg-white'>
      {/* Back Button and Download Button - Hidden on Print */}
      <div className='mb-4 flex items-center justify-between print:hidden'>
        <Link href={backHref}>
          <Button variant='outline' className='flex items-center gap-2'>
            <ArrowLeft size={16} />
            {backLabel}
          </Button>
        </Link>
        <div className='flex gap-2'>
          <Button variant='outline' onClick={() => window.print()} className='flex items-center gap-2'>
            <FileText size={16} />
            Print
          </Button>
          <Button
            onClick={handleDownloadPDF}
            className='flex items-center gap-2 bg-[#0C2957] hover:bg-[#0C2957]/90'
          >
            <Download size={16} />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Staff only: validity, delivery extension, liquidated damages, due diligence (Manual 4.11 - 4.21) */}
      {!poData && purchaseOrderId && <PurchaseOrderCompliancePanel poId={purchaseOrderId} />}

      {/* Printable Content */}
      <div id='purchase-order-content' className='mx-auto max-w-[900px] bg-white text-[#1f2937] shadow-sm ring-1 ring-gray-200 print:shadow-none print:ring-0'>
        <div className='h-1.5 bg-[#FD4A36]' />
        <div className='px-10 py-8 print:px-6'>
          {/* Letterhead */}
          <div className='flex items-start justify-between gap-6'>
            <div>
              <Image src={logoPng} alt='AHNi' width={110} height={110} />
              <p className='mt-2 text-sm font-semibold text-[#0C2957]'>Achieving Health Nigeria Initiative</p>
              <p className='text-xs leading-5 text-gray-500'>
                No. 30 Anthony Enahoro Street, Utako District, Abuja<br />
                +234 9 461 5555 · AHNiOperations@ahnigeria.org
              </p>
            </div>
            <div className='text-right'>
              <h1 className='text-2xl font-semibold uppercase tracking-wide text-[#0C2957]'>Purchase Order</h1>
              <p className='mt-1 text-sm font-semibold'>{po?.purchase_order_number}</p>
              <p className='text-xs text-gray-500'>Date: {fmt(po?.purchase_date)}</p>
            </div>
          </div>

          {/* Supplier and order */}
          <div className='mt-8 grid grid-cols-2 gap-10 border-t border-gray-200 pt-6 text-sm'>
            <div>
              <p className='mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-500'>Supplier</p>
              <p className='font-semibold text-[#0C2957]'>{po?.vendor_detail?.company_name || '-'}</p>
              {po?.vendor_detail?.company_registration_number && <p className='text-gray-600'>Reg. no. {po.vendor_detail.company_registration_number}</p>}
              {po?.vendor_detail?.email && <p className='text-gray-600'>{po.vendor_detail.email}</p>}
            </div>
            <div>
              <p className='mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-500'>Order details</p>
              <dl className='grid grid-cols-[130px_1fr] gap-y-1'>
                {po?.purchase_request_detail?.ref_number && (<><dt className='text-gray-500'>Purchase request</dt><dd>{po.purchase_request_detail.ref_number}</dd></>)}
                {po?.solicitation_detail?.rfq_id && (<><dt className='text-gray-500'>RFQ</dt><dd>{po.solicitation_detail.rfq_id}</dd></>)}
                <dt className='text-gray-500'>Deliver to</dt><dd>{po?.location_detail?.name || '-'}</dd>
                {po?.delivery_lead_time && (<><dt className='text-gray-500'>Delivery</dt><dd>{po.delivery_lead_time}</dd></>)}
                {(po?.revised_delivery_date || po?.delivery_date) && (
                  <><dt className='text-gray-500'>Delivery due</dt><dd>{fmt(po.revised_delivery_date || po.delivery_date)}{po?.revised_delivery_date && po?.delivery_date ? ` (extended from ${fmt(po.delivery_date)})` : ''}</dd></>
                )}
                <dt className='text-gray-500'>Valid until</dt><dd>{po?.validity_end_date ? fmt(po.validity_end_date) : '60 days from issue'}</dd>
                {po?.is_supplementary && (<><dt className='text-gray-500'>Supplementary to</dt><dd>{po?.original_purchase_order_number || 'the original order'}</dd></>)}
                {Number(po?.advance_payment_percent || 0) > 0 && (<><dt className='text-gray-500'>Advance payment</dt><dd>{Number(po.advance_payment_percent)}% ({money(po.advance_payment_amount)}), against a bank guarantee</dd></>)}
                <dt className='text-gray-500'>Payment terms</dt><dd>{po?.payment_terms || '-'}</dd>
                {(po?.assignee_detail?.name || po?.assignee_detail?.full_name) && (<><dt className='text-gray-500'>Procurement officer</dt><dd>{po.assignee_detail.name || po.assignee_detail.full_name}</dd></>)}
              </dl>
            </div>
          </div>

          {/* Items */}
          <table className='mt-8 w-full text-sm'>
            <thead>
              <tr className='border-b-2 border-[#0C2957] text-left text-[11px] uppercase tracking-wider text-gray-500'>
                <th className='w-10 py-2 font-semibold'>#</th>
                <th className='py-2 font-semibold'>Description</th>
                <th className='py-2 text-right font-semibold'>Qty</th>
                <th className='py-2 pl-4 font-semibold'>Unit</th>
                <th className='py-2 text-right font-semibold'>Unit price</th>
                <th className='py-2 text-right font-semibold'>Amount</th>
              </tr>
            </thead>
            <tbody>
              {po?.purchase_order_items?.map((item: any, index: number) => (
                <tr key={item.id} className='border-b border-gray-200 align-top'>
                  <td className='py-3 text-gray-500'>{index + 1}</td>
                  <td className='py-3'>
                    <p className='font-medium'>{item.item_detail?.name || 'Item'}</p>
                    {item.description && item.description !== item.item_detail?.name && <p className='text-xs text-gray-500'>{item.description}</p>}
                    {!poData && (
                      <div className='print:hidden' data-html2canvas-ignore='true'>
                        <DocumentClass compact document='purchase_order_item' id={item.id} projectId={po?.project}
                                       label={item.charge_class_label} classId={item.charge_class} />
                      </div>
                    )}
                  </td>
                  <td className='py-3 text-right tabular-nums'>{Number(item.quantity).toLocaleString()}</td>
                  <td className='py-3 pl-4 text-gray-600'>{item.uom || item.item_detail?.uom || 'EA'}</td>
                  <td className='py-3 text-right tabular-nums'>{money(item.unit_price)}</td>
                  <td className='py-3 text-right tabular-nums'>{money(item.total_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className='mt-4 flex justify-end'>
            <div className='w-72 text-sm'>
              <div className='flex justify-between border-t-2 border-[#0C2957] pt-2 text-base font-semibold text-[#0C2957]'>
                <span>Total (NGN)</span><span className='tabular-nums'>{money(totalCost)}</span>
              </div>
              <p className='mt-1 text-right text-xs italic text-gray-500'>{grandTotal}</p>
            </div>
          </div>

          {/* Key terms */}
          <div className='mt-8 border-t border-gray-200 pt-6'>
            <div className='flex items-baseline justify-between'>
              <p className='text-[11px] font-semibold uppercase tracking-wider text-gray-500'>Key terms</p>
              <Link href={termsHref ?? `/dashboard/procurement/purchase-order/${purchaseOrderId}/terms-and-conditions`} target='_blank' className='text-xs text-[#FD4A36] hover:underline print:hidden'>
                Full terms and conditions
              </Link>
            </div>
            <ol className='mt-2 list-decimal space-y-1 pl-5 text-xs leading-5 text-gray-600'>
              {KEY_TERMS.map((t) => <li key={t}>{t}</li>)}
            </ol>
            <p className='mt-3 text-xs text-gray-600'>
              This order is subject to AHNi&apos;s Standard Purchase Order Terms and Conditions, which prevail over any other terms.
              {po?.terms_accepted_at && <> Accepted by the supplier{po?.agreed_by_detail?.name && po.agreed_by_detail.name !== 'N/A' ? ` (${po.agreed_by_detail.name})` : ''} on {fmt(po.terms_accepted_at)}.</>}
            </p>
          </div>

          {/* Approvals */}
          <div className='mt-8 grid grid-cols-3 gap-8 border-t border-gray-200 pt-6 text-sm'>
            {[
              ['Reviewed by', po?.reviewed_by_detail?.name, po?.reviewed_datetime],
              ['Authorised by', po?.authorized_by_detail?.name, po?.authorized_datetime],
              ['Approved by', po?.approved_by_detail?.name, po?.approved_date],
            ].map(([label, name, when]) => (
              <div key={label as string}>
                <p className='text-[11px] font-semibold uppercase tracking-wider text-gray-500'>{label}</p>
                <p className='mt-3 border-b border-gray-300 pb-1 font-medium'>{name || ' '}</p>
                <p className='mt-1 text-xs text-gray-500'>{name ? `Approved electronically, ${fmt(when as string)}` : 'Pending'}</p>
              </div>
            ))}
          </div>

          <p className='mt-10 text-center text-[11px] text-gray-400'>
            Computer-generated purchase order, valid without a physical signature. Questions: AHNiOperations@ahnigeria.org
          </p>
        </div>
      </div>
    </section>
  );
};

export default Order;
