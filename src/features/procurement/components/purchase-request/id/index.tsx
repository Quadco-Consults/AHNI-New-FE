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

import logoPng from "assets/imgs/logo.png";
import { memoDisplay } from "@/features/procurement/utils/memoDisplay";
import { groupPrItems } from "@/features/procurement/utils/prItemGroups";
import { FileText, Download } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import React, { useRef } from "react";
import { useAppDispatch } from "@/hooks/useStore";
import { openDialog } from "@/store/ui";
import { DialogType } from "@/constants/dialogs";
import { useDepartmentFeatures } from "@/hooks/useDepartmentFeatures";
import ProcurementReturnNotice from "@/features/procurement/components/purchase-request/ProcurementReturnNotice";
import AhniPurchaseRequestForm from "@/features/procurement/components/purchase-request/AhniPurchaseRequestForm";

const PurchaseRequesttDetails = () => {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const printRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useGetPurchaseRequestById(id as string);
  const { canAccessProcurementFeatures } = useDepartmentFeatures();
  const dispatch = useAppDispatch();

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
  const grandTotal = data?.data?.items.reduce(
    // @ts-ignore
    (sum, row) => sum + Number(row.amount),
    0
  );

  return (
    <section className='min-h-screen bg-white p-4 max-w-4xl mx-auto print:p-2 print:max-w-full print:min-h-0'>
      <style>{`@media print { @page { size: A4; margin: 12mm; } }`}</style>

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

      {/* Who buys this request; the State Team Lead (state purchases up to N1,814,000) or the Head of
          Procurement's team assigns the buying officer */}
      {(data?.data as any)?.status === "Approved" && (
        <div className='mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-4 text-sm print:hidden'>
          <div>
            <p><span className='text-gray-500'>Bought by: </span>{(data?.data as any)?.bought_by || "-"}</p>
            <p><span className='text-gray-500'>Buying officer: </span>
              {(data?.data as any)?.assigned_to_detail?.name
                ? [(data?.data as any).assigned_to_detail.name, (data?.data as any).assigned_to_detail.position].filter(Boolean).join(", ")
                : "Not assigned yet"}</p>
          </div>
          {(data?.data as any)?.can_assign_officer && (
            <Button
              onClick={() => dispatch(openDialog({
                type: DialogType.AssignPurchaseRequestModal,
                dialogProps: { id: (data?.data as any)?.id, assignedTo: (data?.data as any)?.assigned_to?.id ?? (data?.data as any)?.assigned_to },
              }))}
            >
              {(data?.data as any)?.assigned_to ? "Change buying officer" : "Assign buying officer"}
            </Button>
          )}
        </div>
      )}

      {/* Procurement plan flag, band and justifications (Manual 4.3, 4.22) - not printed */}
      {/* Procurement plan and justifications are the Procurement Unit's work; requesters do not see them */}
      {id && canAccessProcurementFeatures && <PurchaseRequestCompliancePanel prId={id as string} />}
      {id && !canAccessProcurementFeatures && <ProcurementReturnNotice pr={data?.data} prId={id as string} />}

      {/* Printable Content */}
      <div ref={printRef}>

      <AhniPurchaseRequestForm pr={data?.data} memo={memo} />

      {/* Specification Document Section - Hidden on Print */}
      <div className='bg-white border border-gray-200 rounded-lg p-4 print:hidden'>
        <div className='mb-3'>
          <h3 className='text-base font-semibold text-gray-800 mb-1'>Specification Document</h3>
          <p className='text-gray-600 text-xs'>Additional documentation and specifications</p>
        </div>

        {data?.data?.specification_document ? (
          <Link href={data.data.specification_document} target='_blank' title={"Specification Document"}>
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
