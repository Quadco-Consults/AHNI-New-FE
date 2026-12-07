"use client";

import JobCompletion from "@/features/procurement/components/service-order/JobCompletion";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useEffect, useState, type ReactNode } from "react";
import { useGetSinglePurchaseOrder } from "@/features/procurement/controllers";
import { toast } from "sonner";
import { downloadDocumentPdf } from "@/components/documents/downloadDocumentPdf";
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
import AhniPurchaseOrder from "@/features/procurement/components/purchase-order/AhniPurchaseOrder";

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

  // Save as PDF function - Client-side generation
  const handleDownloadPDF = async () => {
    try {
      await downloadDocumentPdf(document.getElementById('purchase-order-content'), `PO-${String(data?.data?.purchase_order_number || purchaseOrderId).replace(/[^a-zA-Z0-9]/g, '-')}.pdf`);
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Could not open the document for saving. Please try again.');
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
            Save as PDF
          </Button>
        </div>
      </div>

      {/* Staff only: validity, delivery extension, liquidated damages, due diligence (Manual 4.11 - 4.21) */}
      {!poData && purchaseOrderId && <PurchaseOrderCompliancePanel poId={purchaseOrderId} />}

      {/* Printable Content */}
      {(() => {
        const items: any[] = po?.purchase_order_items || [];
        // an FCO shows as its code ("FCO-ACEBAY"), not the project title after it
        const fcoCode = (d: any) => (d?.code || d?.name || String(d?.display || "").split(" — ")[0] || "").trim();
        const fcos = Array.from(new Set(items.map((it) => fcoCode(it.fco_number_detail)).filter(Boolean)));
        const project = items.map((it) => it.fco_number_detail?.project?.title).find(Boolean);
        const isId = (v: any) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ""));
        const sig = (d: any, at: any) => ({ name: d?.name, position: d?.position || "", date: at, done: !!d?.name });
        return (
          <AhniPurchaseOrder
            id='purchase-order-content'
            poNumber={po?.purchase_order_number}
            date={po?.purchase_date || po?.created_datetime}
            vendor={po?.vendor_detail?.company_name}
            requestingUnit={po?.department_detail?.name || project || ''}
            deliveryLeadtime={po?.delivery_lead_time || ''}
            shipTo={po?.location_detail?.name || po?.location_detail?.full_location || ''}
            fco={fcos.join(', ')}
            paymentTerms={po?.payment_terms || ''}
            lines={items.map((item: any) => ({
              fco: fcoCode(item.fco_number_detail),
              qty: item.quantity,
              uom: item.uom || item.item_detail?.uom || '',
              description: (
                <>
                  {item.item_detail?.name || 'Item'}
                  {item.description && item.description !== item.item_detail?.name && !isId(item.description) ? ` - ${item.description}` : ''}
                  {!poData && (
                    <div className='print:hidden' data-html2canvas-ignore='true'>
                      <DocumentClass compact document='purchase_order_item' id={item.id} projectId={po?.project}
                                     label={item.charge_class_label} classId={item.charge_class} />
                    </div>
                  )}
                </>
              ),
              unitPrice: item.unit_price,
              total: item.total_price,
            }))}
            grandTotal={totalCost}
            grandTotalWords={grandTotal}
            authorised={sig(po?.authorized_by_detail, po?.authorized_datetime)}
            approved={sig(po?.approved_by_detail, po?.approved_date)}
            vendorAcceptance={{ name: po?.agreed_by_detail?.name, date: po?.terms_accepted_at }}
            extra={
              <Link href={termsHref ?? `/dashboard/procurement/purchase-order/${purchaseOrderId}/terms-and-conditions`} target='_blank' className='mt-1 inline-block text-[12px] underline print:hidden' data-html2canvas-ignore>
                AHNi Standard Purchase Order Terms and Conditions
              </Link>
            }
          />
        );
      })()}

      {/* Services on a purchase order are certified by a job completion certificate, not a GRN (Manual 4.17.10) */}
      {(() => {
        const po: any = data?.data;
        const isService = (l: any) => ["SERVICE", "SERVICES", "WORK", "WORKS"].includes(
          String(l?.item_detail?.category_detail?.job_category || "").toUpperCase());
        const lines: any[] = (po?.purchase_order_items || []).filter(isService);
        if (!po || !lines.length || !["APPROVED", "AGREED"].includes(String(po.status_level || "").toUpperCase())) return null;
        const value = lines.reduce((s, l) => s + Number(l.total_price ?? (Number(l.quantity || 0) * Number(l.unit_price || 0))), 0);
        return (
          <JobCompletion
            purchaseOrderId={purchaseOrderId}
            departmentId={typeof po.department === "object" ? po.department?.id : po.department}
            orderValue={value}
          />
        );
      })()}
    </section>
  );
};

export default Order;
