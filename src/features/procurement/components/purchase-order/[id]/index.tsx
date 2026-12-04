"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useEffect, useState, type ReactNode } from "react";
import { useGetSinglePurchaseOrder } from "@/features/procurement/controllers";
import { toast } from "sonner";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { toWords } from "number-to-words";
import { Download, ArrowLeft, FileText } from 'lucide-react';
import {
  AmountInWords,
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  SignatureBlock,
  docDate,
  docMoney,
  docNumber,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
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
        toWords(grandTotalNum).replace(/\b([a-z])/g, (m: string) => m.toUpperCase()) + " Naira Only";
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
      <DocumentPage id='purchase-order-content'>
        <DocumentHeader
          title='Purchase Order'
          reference={po?.purchase_order_number}
          referenceLabel='PO No'
          date={po?.purchase_date}
        />

        <DocSection title='Supplier'>
          <DocFields
            rows={[
              ['Supplier', po?.vendor_detail?.company_name || '-'],
              ['Reg. no.', po?.vendor_detail?.company_registration_number || '-'],
              ['Email', po?.vendor_detail?.email || '-'],
              ['Deliver to', po?.location_detail?.name || '-'],
            ]}
          />
        </DocSection>

        <DocSection title='Order details'>
          <DocFields
            rows={[
              ...(po?.purchase_request_detail?.ref_number ? [['Purchase request', po.purchase_request_detail.ref_number] as [ReactNode, ReactNode]] : []),
              ...(po?.solicitation_detail?.rfq_id ? [['RFQ', po.solicitation_detail.rfq_id] as [ReactNode, ReactNode]] : []),
              ...(po?.delivery_lead_time ? [['Delivery', po.delivery_lead_time] as [ReactNode, ReactNode]] : []),
              ...((po?.revised_delivery_date || po?.delivery_date)
                ? [['Delivery due', `${docDate(po.revised_delivery_date || po.delivery_date)}${po?.revised_delivery_date && po?.delivery_date ? ` (extended from ${docDate(po.delivery_date)})` : ''}`] as [ReactNode, ReactNode]]
                : []),
              ['Valid until', po?.validity_end_date ? docDate(po.validity_end_date) : '60 days from issue'],
              ...(po?.is_supplementary ? [['Supplementary to', po?.original_purchase_order_number || 'the original order'] as [ReactNode, ReactNode]] : []),
              ...(Number(po?.advance_payment_percent || 0) > 0
                ? [['Advance payment', `${Number(po.advance_payment_percent)}% (${docMoney(po.advance_payment_amount)}), against a bank guarantee`] as [ReactNode, ReactNode]]
                : []),
              ['Payment terms', po?.payment_terms || '-'],
              ...((po?.assignee_detail?.name || po?.assignee_detail?.full_name)
                ? [['Procurement officer', po.assignee_detail.name || po.assignee_detail.full_name] as [ReactNode, ReactNode]]
                : []),
            ]}
          />
        </DocSection>

        <DocSection title='Items'>
          <table className={docTable}>
            <thead>
              <tr>
                <th className={`${docTh} w-10`}>S/N</th>
                <th className={docTh}>Description</th>
                <th className={docThRight}>Qty</th>
                <th className={docTh}>Unit</th>
                <th className={docThRight}>Unit price (NGN)</th>
                <th className={docThRight}>Amount (NGN)</th>
              </tr>
            </thead>
            <tbody>
              {po?.purchase_order_items?.map((item: any, index: number) => (
                <tr key={item.id}>
                  <td className={docTd}>{index + 1}</td>
                  <td className={docTd}>
                    <p className='font-semibold'>{item.item_detail?.name || 'Item'}</p>
                    {item.description && item.description !== item.item_detail?.name && <p className='text-[12px]'>{item.description}</p>}
                    {!poData && (
                      <div className='print:hidden' data-html2canvas-ignore='true'>
                        <DocumentClass compact document='purchase_order_item' id={item.id} projectId={po?.project}
                                       label={item.charge_class_label} classId={item.charge_class} />
                      </div>
                    )}
                  </td>
                  <td className={docTdRight}>{docNumber(item.quantity)}</td>
                  <td className={docTd}>{item.uom || item.item_detail?.uom || 'EA'}</td>
                  <td className={docTdRight}>{docMoney(item.unit_price)}</td>
                  <td className={docTdRight}>{docMoney(item.total_price)}</td>
                </tr>
              ))}
              <tr className='font-bold'>
                <td className={`${docTd} text-right`} colSpan={5}>Total (NGN)</td>
                <td className={docTdRight}>{docMoney(totalCost)}</td>
              </tr>
            </tbody>
          </table>
          <AmountInWords>{grandTotal}</AmountInWords>
        </DocSection>

        <DocSection title='Key terms'>
          <ol className='list-decimal space-y-0.5 pl-5 text-[13px]'>
            {KEY_TERMS.map((t) => <li key={t}>{t}</li>)}
          </ol>
          <p className='mt-2 text-[13px]'>
            This order is subject to AHNi&apos;s Standard Purchase Order Terms and Conditions, which prevail over any other terms.
            {po?.terms_accepted_at && <> Accepted by the supplier{po?.agreed_by_detail?.name && po.agreed_by_detail.name !== 'N/A' ? ` (${po.agreed_by_detail.name})` : ''} on {docDate(po.terms_accepted_at)}.</>}
          </p>
          <Link href={termsHref ?? `/dashboard/procurement/purchase-order/${purchaseOrderId}/terms-and-conditions`} target='_blank' className='mt-1 inline-block text-[13px] underline print:hidden' data-html2canvas-ignore>
            Full terms and conditions
          </Link>
        </DocSection>

        <SignatureBlock
          columns={3}
          signatories={[
            { label: 'Reviewed by', name: po?.reviewed_by_detail?.name, date: po?.reviewed_datetime, done: !!po?.reviewed_by_detail?.name },
            { label: 'Authorised by', name: po?.authorized_by_detail?.name, date: po?.authorized_datetime, done: !!po?.authorized_by_detail?.name },
            { label: 'Approved by', name: po?.approved_by_detail?.name, date: po?.approved_date, done: !!po?.approved_by_detail?.name },
          ]}
        />

        <DocumentFooter note='Computer-generated purchase order, valid without a physical signature. Questions: AHNiOperations@ahnigeria.org' />
      </DocumentPage>
    </section>
  );
};

export default Order;
