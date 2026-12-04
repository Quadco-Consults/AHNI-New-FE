"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useEffect, useState, type ReactNode } from "react";
import {
  useGetSingleServiceOrder,
  useReviewServiceOrder,
  useAuthorizeServiceOrder,
  useApproveServiceOrder,
  useAgreeServiceOrder
} from "@/features/procurement/controllers/serviceOrderController";
import { toast } from "sonner";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { toWords } from "number-to-words";
import { Download, ArrowLeft, Check } from 'lucide-react';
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

const SO_TERMS = [
  "The Vendor hereby undertakes not to advertise or otherwise make public the fact that such vendor is a supplier to AHNI.",
  "The Vendor shall in no other manner whatsoever use the name, emblem, logo or official seal/stamp of AHNi in connection with its business or service.",
  "A Check/Bank transfer for the Grand Total less withholding tax for Goods, Works or Services render shall be made payable to the Vendor upon confirmation and acceptance by AHNI.",
  "Payment shall be made within 10 working days after acceptance by AHNi and submission of payment INVOICE by the Vendor.",
  "This Service Order once issued is valid only for a period of 60 days unless it is otherwise extended in writing by AHNI.",
  "All Items listed in the Service Order are subject to Final Inspection and Acceptance by AHNi before payment is made to the Vendor.",
  "Withholding Tax (WHT) will be deducted from the Grand Total in compliance with relevant Tax Laws.",
  "The Vendor will carry out duties and functions as described in this Service Order and/or Scope of Work/Annex. The Scope of Work/Annex can be amended during the validity period of the Service Order with the Vendor's agreement. Such amendment must be done in writing with signatures of both parties.",
  "It is AHNi's policy to comply with the laws and regulations of Nigeria, United States Government, European Union and the United Nations concerning the ineligibility of vendors, contractors, and service providers for reasons of FRAUD, CORRUPTION, TERRORISM, CHILD ABUSE and HUMAN TRAFFICKING. AHNi is prohibited from doing business with or providing support to any persons or entities that have been found to be engaged in or provide support for any such activities.",
];

const Order = () => {

  const params = useParams();
  const router = useRouter();
  const [grandTotal, setGrandTotal] = useState("");
  const serviceOrderId = params?.id as string;
  const { data, refetch } = useGetSingleServiceOrder(serviceOrderId);
  const so: any = data?.data;

  // Approval hooks
  const { reviewServiceOrder, isLoading: isReviewing } = useReviewServiceOrder(serviceOrderId);
  const { authorizeServiceOrder, isLoading: isAuthorizing } = useAuthorizeServiceOrder(serviceOrderId);
  const { approveServiceOrder, isLoading: isApproving } = useApproveServiceOrder(serviceOrderId);
  const { agreeServiceOrder, isLoading: isAgreeing } = useAgreeServiceOrder(serviceOrderId);

  // Download PDF function - Client-side generation
  const handleDownloadPDF = async () => {
    try {
      toast.info('Generating PDF...');

      const element = document.getElementById('service-order-content');
      if (!element) {
        toast.error('Service order content not found');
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

      const soNumber = data?.data?.service_order_number || serviceOrderId;
      const fileName = `SO-${soNumber.replace(/[^a-zA-Z0-9]/g, '-')}.pdf`;

      pdf.save(fileName);

      toast.success('PDF downloaded successfully');
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF. Please try again.');
    }
  };

  // Approval handlers
  const handleReview = async () => {
    try {
      await reviewServiceOrder();
      toast.success('Service Order reviewed successfully');
      refetch();
    } catch (error) {
      toast.error('Failed to review Service Order');
    }
  };

  const handleAuthorize = async () => {
    try {
      await authorizeServiceOrder();
      toast.success('Service Order authorized successfully');
      refetch();
    } catch (error) {
      toast.error('Failed to authorize Service Order');
    }
  };

  const handleApprove = async () => {
    try {
      await approveServiceOrder();
      toast.success('Service Order approved successfully');
      refetch();
    } catch (error) {
      toast.error('Failed to approve Service Order');
    }
  };

  const handleAgree = async () => {
    try {
      await agreeServiceOrder();
      toast.success('Service Order agreed successfully');
      refetch();
    } catch (error) {
      toast.error('Failed to agree Service Order');
    }
  };

  const totalCost = data?.data?.service_order_items?.reduce(
    (sum: number, item: any) => sum + parseFloat(item.total_price || '0'),
    0
  ) || 0;

  useEffect(() => {
    if (data?.data?.service_order_items) {
      const grandTotalNum = data?.data?.service_order_items?.reduce(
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
      {/* Back Button and Action Buttons - Hidden on Print */}
      <div className='mb-4 flex items-center justify-between print:hidden action-buttons'>
        <Link href='/dashboard/procurement/service-orders'>
          <Button variant='outline' className='flex items-center gap-2'>
            <ArrowLeft size={16} />
            Back to List
          </Button>
        </Link>
        <div className='flex items-center gap-2'>
          {/* Approval Workflow Buttons */}
          {data?.data?.status === 'PENDING' && (
            <Button
              onClick={handleReview}
              disabled={isReviewing}
              className='flex items-center gap-2 bg-blue-600 hover:bg-blue-700'
            >
              <Check size={16} />
              {isReviewing ? 'Reviewing...' : 'Review'}
            </Button>
          )}
          {data?.data?.status === 'REVIEWED' && (
            <Button
              onClick={handleAuthorize}
              disabled={isAuthorizing}
              className='flex items-center gap-2 bg-purple-600 hover:bg-purple-700'
            >
              <Check size={16} />
              {isAuthorizing ? 'Authorizing...' : 'Authorize'}
            </Button>
          )}
          {data?.data?.status === 'AUTHORIZED' && (
            <Button
              onClick={handleApprove}
              disabled={isApproving}
              className='flex items-center gap-2 bg-amber-600 hover:bg-amber-700'
            >
              <Check size={16} />
              {isApproving ? 'Approving...' : 'Approve'}
            </Button>
          )}
          {data?.data?.status === 'APPROVED' && (
            <Button
              onClick={handleAgree}
              disabled={isAgreeing}
              className='flex items-center gap-2 bg-teal-600 hover:bg-teal-700'
            >
              <Check size={16} />
              {isAgreeing ? 'Agreeing...' : 'Agree & Accept'}
            </Button>
          )}
          <Button
            onClick={handleDownloadPDF}
            className='flex items-center gap-2 bg-green-600 hover:bg-green-700'
          >
            <Download size={16} />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Printable Content */}
      <DocumentPage id='service-order-content'>
        <DocumentHeader
          title='Service Order'
          reference={so?.service_order_number}
          referenceLabel='SO No'
          date={so?.order_date}
          dateLabel='Order Date'
        />
        <p className='-mt-3 mb-3 text-center text-[12px]'>
          Tel: +234-09-4615555 / +234-09-461500 &nbsp;|&nbsp; Fax: +234-09-4615511 &nbsp;|&nbsp; Email: info@ahnigeria.org.ng
        </p>

        <DocSection title='Vendor'>
          <DocFields
            rows={[
              ['Company name', so?.vendor_detail?.company_name || 'N/A'],
              ['Registration no.', so?.vendor_detail?.company_registration_number || 'N/A'],
              ['Email address', so?.vendor_detail?.email || 'N/A'],
              ['Business type', so?.vendor_detail?.type_of_business || 'N/A'],
            ]}
          />
        </DocSection>

        <DocSection title='Order details'>
          <DocFields
            rows={[
              ['Order date', so?.order_date ? docDate(so.order_date) : 'N/A'],
              ['Status', so?.status || 'N/A'],
              ...(so?.purchase_request_detail ? [['Purchase request', so.purchase_request_detail.ref_number] as [ReactNode, ReactNode]] : []),
              ['Delivery location', so?.location_detail?.name || 'AHNi Office - Abuja'],
              ['Payment terms', so?.payment_terms || 'Net 30 Days'],
              ...(so?.comment ? [['Comments', so.comment] as [ReactNode, ReactNode]] : []),
            ]}
          />
        </DocSection>

        <DocSection title='Order items'>
          <table className={docTable}>
            <thead>
              <tr>
                <th className={`${docTh} w-10`}>S/N</th>
                <th className={docTh}>Item description</th>
                <th className={docThRight}>Quantity</th>
                <th className={docTh}>UOM</th>
                <th className={docThRight}>Unit price (NGN)</th>
                <th className={docThRight}>Amount (NGN)</th>
              </tr>
            </thead>
            <tbody>
              {so?.service_order_items?.map((item: any, index: number) => (
                <tr key={item.id}>
                  <td className={docTd}>{index + 1}</td>
                  <td className={docTd}>
                    <p className='font-semibold'>{item.item_detail?.name || 'Item'}</p>
                    {item.item_detail?.description && <p className='text-[12px]'>{item.item_detail.description}</p>}
                    {item.description && <p className='text-[12px]'>{item.description}</p>}
                  </td>
                  <td className={docTdRight}>{docNumber(item.quantity)}</td>
                  <td className={`${docTd} uppercase`}>{item.uom || item.item_detail?.uom || 'EA'}</td>
                  <td className={docTdRight}>{docMoney(item.unit_price)}</td>
                  <td className={docTdRight}>{docMoney(item.total_price)}</td>
                </tr>
              ))}
              <tr className='font-bold'>
                <td colSpan={5} className={`${docTd} text-right`}>Grand total (NGN)</td>
                <td className={docTdRight}>{docMoney(totalCost)}</td>
              </tr>
            </tbody>
          </table>
          <AmountInWords>{grandTotal}</AmountInWords>
        </DocSection>

        <DocSection title='Terms and conditions (summary)'>
          <p className='mb-1 text-[12px] italic'>
            The following are key highlights. For the complete legal terms see the Standard Service Order Terms and Conditions.
          </p>
          <ol className='list-decimal space-y-0.5 pl-5 text-[13px]'>
            {SO_TERMS.map((t) => <li key={t}>{t}</li>)}
          </ol>
          <p className='mt-2 text-[13px]'>
            By accepting this Service Order, the Vendor agrees to be bound by all terms and conditions outlined in the complete Standard Service Order Terms and Conditions.
          </p>
          <Link href={`/dashboard/procurement/service-orders/${serviceOrderId}/terms-and-conditions`} target='_blank' className='mt-1 inline-block text-[13px] underline print:hidden' data-html2canvas-ignore>
            View full terms and conditions
          </Link>
        </DocSection>

        <SignatureBlock
          title='Approval'
          columns={3}
          signatories={[
            { label: 'Reviewed by', name: so?.reviewed_by_detail?.name || 'Pending review', date: so?.reviewed_datetime, done: !!so?.reviewed_by_detail?.name },
            { label: 'Authorised by', name: so?.authorized_by_detail?.name || 'Pending authorisation', date: so?.authorized_datetime, done: !!so?.authorized_by_detail?.name },
            { label: 'Approved by', name: so?.approved_by_detail?.name || 'Pending approval', date: so?.approved_date, done: !!so?.approved_by_detail?.name },
          ]}
        />

        <DocumentFooter note='This is a computer-generated service order and is valid without signature. For inquiries, please contact the procurement department at procurement@ahni.org' />
      </DocumentPage>
    </section>
  );
};

export default Order;
