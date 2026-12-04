"use client";

import PurchaseRequestCompliancePanel from "@/features/procurement/components/compliance/purchase-request/PurchaseRequestCompliancePanel";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useGetPurchaseRequestById } from "@/features/procurement/controllers/purchaseRequestController";
import { useGetActivityMemo } from "@/features/procurement/controllers/activityMemoController";
import { LoadingSpinner } from "@/components/Loading";
import Card from "@/components/Card";
import GoBack from "@/components/GoBack";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { memoDisplay } from "@/features/procurement/utils/memoDisplay";
import { groupPrItems } from "@/features/procurement/utils/prItemGroups";
import { FileText, Download } from 'lucide-react';
import { Button } from "@/components/ui/button";
import React, { useRef } from "react";
import {
  DocFields,
  DocSection,
  DocTextBlock,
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
import DocumentClass from "@/features/finance/components/classes/DocumentClass";

const PurchaseRequesttDetails = () => {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const printRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useGetPurchaseRequestById(id as string);

  // Download as PDF function
  const handleDownloadPDF = () => {
    if (printRef.current) {
      window.print();
    }
  };

  // Helper function to safely render any value as string
  const safeRender = (value: any): string => {
    if (value === null || value === undefined) return 'N/A';
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return value.toString();
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'object') {
      // Handle specific object types that might be rendered
      // Handle category objects with {id, name, description, code, serial_number, job_category}
      if (value && 'job_category' in value && 'code' in value && 'serial_number' in value) {
        return value.name || value.description || `Category ${value.code}` || 'Category';
      }
      // Handle item objects
      if (value && 'name' in value) return value.name;
      if (value && 'title' in value) return value.title;
      if (value && 'description' in value) return value.description;
      // Return a safe string representation
      return '[Object]';
    }
    return String(value);
  };

  // Helper function to extract user name
  const getUserName = (user: any): string => {
    if (!user) return 'N/A';

    // If it's a string (likely an ID), return N/A as we need to fetch the user details
    if (typeof user === 'string' || typeof user === 'number') {
      return 'N/A'; // Don't show IDs to users, just show N/A
    }

    // If it's an object with name property
    if (user.name) return user.name;

    // If it has first_name and last_name
    if (user.first_name && user.last_name) {
      return `${user.first_name} ${user.last_name}`;
    }

    // If it has email as fallback
    if (user.email) return user.email;

    // If it has username
    if (user.username) return user.username;

    return 'N/A';
  };

  // Helper function to format date
  const formatDate = (date: string | null | undefined): string => {
    if (!date) return 'N/A';
    try {
      return new Date(date).toLocaleDateString('en-GB', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return date; // Return as is if parsing fails
    }
  };

  // Get the activity memo ID from the purchase request
  const activityMemoId = data?.data?.request_memo;

  // Fetch activity memo data if we have the ID
  const { data: activityMemoData } = useGetActivityMemo(activityMemoId as string, !!activityMemoId);
  const memo: any = (activityMemoData as any)?.data ?? activityMemoData;
  const md = memoDisplay(memo);

  // Debug console.log commented to prevent render loops
  // console.log("=== PURCHASE REQUEST DEBUG ===");
  // console.log("Purchase request data:", data);
  // console.log("Activity memo ID:", activityMemoId);
  // console.log("Activity memo data:", activityMemoData);
  // console.log("Items structure:", data?.data?.items);
  // console.log("=== USER FIELDS DEBUG ===");
  // console.log("requested_by_detail:", data?.data?.requested_by_detail);
  // console.log("reviewed_by_detail:", data?.data?.reviewed_by_detail);
  // console.log("authorised_by_detail:", data?.data?.authorised_by_detail);
  // console.log("approved_by_detail:", data?.data?.approved_by_detail);
  // console.log("All purchase request fields:", data?.data ? Object.keys(data.data) : 'No data');
  // if (data?.data?.items?.[0]) {
  //   console.log("First item full:", data.data.items[0]);
  //   console.log("First item keys:", Object.keys(data.data.items[0]));
  //   console.log("item field:", data.data.items[0].item);
  //   console.log("item_detail field:", data.data.items[0].item_detail);
  //   console.log("FCO details:", data.data.items[0].fconumber_details);
  //   console.log("FCO number:", data.data.items[0].fco_number);
  // }

  if (isLoading) {
    return <LoadingSpinner />;
  }

  // @ts-ignore
  const pr: any = data?.data;
  // FCO / activity number for an item: memo FCOs, then the item's own
  const fcoLabel = (row: any): string => {
    const names = (list: any[]) => list.map((fco: any, idx: number) => fco?.module_name || fco?.module_code || fco?.name || fco?.code || `FCO-${idx + 1}`).join(", ");
    if (memo?.fconumber_details?.length) return names(memo.fconumber_details);
    if (row?.fconumber_details?.length) return names(row.fconumber_details);
    if (memo?.activity_detail?.code) return memo.activity_detail.code;
    if (Array.isArray(row?.fco_number) && row.fco_number.length > 0) return `${row.fco_number.length} FCO(s) selected`;
    return row?.fco || row?.activity_number || row?.fconumber || "";
  };
  const userName = (u: any): string => {
    const n = getUserName(u);
    return n === 'N/A' ? '' : n;
  };

  const grandTotal = data?.data?.items.reduce(
    // @ts-ignore
    (sum, row) => sum + Number(row.amount),
    0
  );

  return (
    <section className='min-h-screen bg-white p-4 max-w-4xl mx-auto print:p-0 print:max-w-full print:min-h-0'>

      {/* Back Button and Download Button - Hidden on Print */}
      <div className='mb-4 flex items-center justify-between print:hidden'>
        <GoBack />
        <Button
          onClick={handleDownloadPDF}
          className='flex items-center gap-2 bg-green-600 hover:bg-green-700'
        >
          <Download size={16} />
          Download PDF
        </Button>
      </div>

      {/* Header - Hidden on Print */}
      <div className='bg-white border border-gray-200 rounded-lg p-4 mb-6 print:hidden'>
        <div className='text-center'>
          <h1 className='text-2xl font-bold text-gray-900'>
            Purchase Request Details
          </h1>
          <p className='text-gray-600 mt-1 text-sm'>View purchase request information</p>
        </div>
      </div>

      {/* Procurement plan flag, band and justifications (Manual 4.3, 4.22) - not printed */}
      {id && <PurchaseRequestCompliancePanel prId={id as string} />}

      {/* Printable Content */}
      <div ref={printRef}>
        <DocumentPage>
          <DocumentHeader
            title='Purchase Request Form'
            reference={pr?.ref_number || 'N/A'}
            referenceLabel='PR No'
            date={pr?.date_of_request}
            dateLabel='Date of Request'
          />

          <DocFields
            rows={[
              ['Date of request', pr?.date_of_request ? docDate(pr.date_of_request) : 'N/A'],
              ['Required date', pr?.date_required ? docDate(pr.date_required) : 'N/A'],
              ['Requesting dept.', safeRender(pr?.requesting_department_detail?.name)],
              ['Deliver to', safeRender(pr?.location_detail?.name)],
              ['PR No.', pr?.ref_number || 'N/A'],
              ['Activity memo', memo?.ref_number || (activityMemoId ? 'Linked memo' : 'None (standalone PR)')],
            ]}
          />

          {memo && (
            <DocSection title='Charged to'>
              <DocFields
                rows={[
                  ['Activity', md.activity],
                  ['Project', md.project || 'N/A'],
                  ['Budget line', md.budgetLine],
                  ['Funding source', md.fundingSource],
                ]}
              />
            </DocSection>
          )}

          <DocSection title='Items and services'>
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={`${docTh} w-10`}>S/N</th>
                  <th className={docTh}>Description of items/services</th>
                  <th className={docTh}>FCO</th>
                  <th className={docThRight}>No. of persons/unit</th>
                  <th className={docThRight}>No. of days</th>
                  <th className={docThRight}>Unit cost</th>
                  <th className={docThRight}>Amount (NGN)</th>
                </tr>
              </thead>
              <tbody>
                {groupPrItems((pr?.items || []) as any[]).map((group, g) => (
                  <React.Fragment key={group.heading}>
                    <tr>
                      <td className={`${docTd} font-bold`}>{g + 1}</td>
                      <td colSpan={6} className={`${docTd} font-bold`}>{group.heading}</td>
                    </tr>
                    {group.items.map((row: any, index: number) => (
                      <tr key={row?.id || index}>
                        <td className={docTd}></td>
                        <td className={docTd}>
                          {row.item_detail?.name || row.item_detail?.description || 'N/A'}
                          <DocumentClass compact className='mt-0.5 font-normal' document='purchase_request_item' id={row?.id}
                                         projectId={(data?.data as any)?.project} label={row?.charge_class_label} classId={row?.charge_class} />
                        </td>
                        <td className={docTd}>{fcoLabel(row)}</td>
                        <td className={docTdRight}>{docNumber(row.num_of_persons || row.quantity || 1)}</td>
                        <td className={docTdRight}>{docNumber(row.duration || row.num_of_months || row.num_of_days || 1)}</td>
                        <td className={docTdRight}>{docMoney(row.unit_cost)}</td>
                        <td className={docTdRight}>{docMoney(row.amount || row.amaount || row.sub_total_amount || 0)}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
                <tr className='font-bold'>
                  <td colSpan={6} className={`${docTd} text-right`}>Total</td>
                  <td className={docTdRight}>{docMoney(grandTotal)}</td>
                </tr>
              </tbody>
            </table>
            <DocTextBlock label='Special instructions/specification' minHeight={32}>{pr?.special_instruction || ''}</DocTextBlock>
          </DocSection>

          <SignatureBlock
            title='Approval'
            signatories={[
              {
                label: 'Requested by',
                name: userName(pr?.requested_by_detail),
                position: pr?.requested_by_detail?.position || '',
                date: pr?.requested_date || pr?.request_date || pr?.date_of_request,
                done: !!(pr?.requested_date || pr?.request_date || pr?.date_of_request),
                doneText: 'Submitted in AHNi ERP',
              },
              { label: 'Reviewed by', name: userName(pr?.reviewed_by_detail), position: pr?.reviewed_by_detail?.position || '', date: pr?.reviewed_date, done: !!pr?.reviewed_date },
              {
                label: 'Authorised by',
                name: userName(pr?.authorized_by_detail || pr?.authorised_by_detail),
                position: (pr?.authorized_by_detail || pr?.authorised_by_detail)?.position || '',
                date: pr?.authorized_date || pr?.authorised_date,
                done: !!(pr?.authorized_date || pr?.authorised_date),
              },
              { label: 'Approved by', name: userName(pr?.approved_by_detail), position: pr?.approved_by_detail?.position || '', date: pr?.approved_date, done: !!pr?.approved_date },
            ]}
          />

          <DocumentFooter note={pr?.status ? `Status: ${String(pr.status).charAt(0)}${String(pr.status).slice(1).toLowerCase()}.` : undefined} />
        </DocumentPage>

      {/* Specification Document Section - Hidden on Print */}
      <div className='mx-auto mt-4 max-w-[800px] rounded-lg border border-gray-200 bg-white p-4 print:hidden'>
        <div className='mb-3'>
          <h3 className='text-base font-semibold text-gray-800 mb-1'>Specification Document</h3>
          <p className='text-gray-600 text-xs'>Additional documentation and specifications</p>
        </div>

        {pr?.specification_document ? (
          <Link href={pr.specification_document} target='_blank' title={"Specification Document"}>
            <div className='bg-gray-50 border border-gray-200 py-3 px-4 rounded flex items-center gap-3 cursor-pointer hover:bg-gray-100 transition-colors'>
              <div className='bg-gray-600 text-white p-2 rounded'>
                <FileText size={16} />
              </div>
              <div>
                <h4 className='font-medium text-gray-800 text-sm'>Specification Document</h4>
                <p className='text-gray-600 text-xs'>Click to view document</p>
              </div>
            </div>
          </Link>
        ) : (
          <div className='bg-gray-50 border border-gray-200 py-3 px-4 rounded flex items-center gap-3'>
            <div className='bg-gray-400 text-white p-2 rounded'>
              <FileText size={16} />
            </div>
            <div>
              <h4 className='font-medium text-gray-600 text-sm'>No Specification Document</h4>
              <p className='text-gray-500 text-xs'>No additional documents attached</p>
            </div>
          </div>
        )}
      </div>
      </div> {/* End of printable content */}

    </section>
  );
};

export default PurchaseRequesttDetails;
