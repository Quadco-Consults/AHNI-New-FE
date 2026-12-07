"use client";

import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHead,
  TableRow,
} from "@/components/ui/table";
import { LoadingSpinner } from "@/components/Loading";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useGetManualBidPrequalificationsBySolicitation } from "@/features/procurement/controllers/manualBidCbaPrequalificationController";
import { useGetSolicitationSubmission } from "@/features/procurement/controllers/vendorBidSubmissionsController";
import { useGetTechnicalPrequalificationBySolicitation } from "@/features/procurement/controllers/technicalPrequalificationController";

interface SummaryOfTechnicalPrequalificationProps {
  solicitationId?: string;
}

const financialCriteria = [
  "FINANCIAL BID OPENING TO ASSESS CONFORMITY TO FINANCIAL QUOTATION LISTED 8",
];

const StatusBadge = ({ status }: { status: string }) => (
  <Badge
    className={cn(
      "px-3 py-1 rounded-lg text-xs font-medium",
      status === "PASSED" && "bg-green-100 text-green-700",
      status === "FAILED" && "bg-red-100 text-red-700",
      status === "PENDING" && "bg-yellow-100 text-yellow-700"
    )}
  >
    {status}
  </Badge>
);

const SummaryOfTechnicalPrequalification = ({
  solicitationId,
}: SummaryOfTechnicalPrequalificationProps) => {
  const { data: submissionData, isLoading: submissionLoading } = useGetSolicitationSubmission(solicitationId as string, !!solicitationId);
  const { data: prequalificationData, isLoading: prequalificationLoading } = useGetManualBidPrequalificationsBySolicitation(solicitationId as string, !!solicitationId);
  // Technical prequalification sheets saved from each vendor's "Evaluate" page
  const { data: technicalData, isLoading: technicalLoading } = useGetTechnicalPrequalificationBySolicitation(solicitationId as string, !!solicitationId);

  if (!solicitationId) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500 mb-2">No solicitation data available</p>
        <p className="text-sm text-gray-400">
          Prequalification summary will appear here once vendors submit their bids.
        </p>
      </div>
    );
  }

  if (submissionLoading || prequalificationLoading || technicalLoading) {
    return <LoadingSpinner />;
  }

  const vendors = submissionData?.data?.data?.results || [];
  const prequalifications = (prequalificationData?.data as any)?.results || [];
  const technicalVendors = technicalData?.vendors || [];

  // One column per criterion recorded on the solicitation's CBA, in criterion order
  const criteriaColumns = Array.from(
    new Map(
      technicalVendors
        .flatMap((v) => v.criteria)
        .sort((a, b) => a.criteria_number - b.criteria_number)
        .map((c) => [c.criteria_number, c.criteria_name] as const)
    ).entries()
  );

  const technicalCounts = {
    passed: technicalVendors.filter((v) => v.overall_status === "PASSED").length,
    failed: technicalVendors.filter((v) => v.overall_status === "FAILED").length,
    pending: technicalVendors.filter((v) => v.overall_status === "PENDING").length,
  };

  // Financial prequalification comes from the manual bid prequalification records
  const didCriteriaPass = (vendor: any, criteriaName: string, stage: "TECHNICAL" | "FINANCIAL") => {
    if (!Array.isArray(prequalifications)) return false;
    const prequalification = prequalifications.find((pq: any) => pq.vendor === vendor?.vendor?.company_name);
    return prequalification?.prequalification?.[stage]?.some(
      (item: any) => item?.criteria === criteriaName && item?.passed
    );
  };

  return (
    <>
      <div>
        <div className='p-4 w-full h-[70px] flex justify-between items-center text-xl'>
          <h3 className='w-[250px] whitespace-nowrap text-red-500 font-medium'>
            STAGE 1 - TECHNICAL PREQUALIFICATION SUMMARY
          </h3>
          <div className=' items-center justify-start ml-6'>
            <p className='font-semibold'> OVERALL ASSESSMENT STATUS</p>
          </div>
        </div>
        <div className='my-8 overflow-x-auto'>
          <Table>
            <TableHeader>
              <TableRow className='text-center'>
                <TableHead className='max-w-[100px] text-center'>S/N</TableHead>
                <TableHead className='w-[150px] text-center'>BIDDER NAME</TableHead>
                {criteriaColumns.map(([number, name]) => (
                  <TableHead key={number} className='text-center' title={name}>
                    CRITERIA {number}
                  </TableHead>
                ))}
                <TableHead className='text-center'>OVERALL ASSESSMENT STATUS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {technicalVendors.map((vendor, index) => (
                <TableRow className='text-start' key={vendor.bid_submission_id}>
                  <TableCell className='max-w-[400px] text-center'>{index + 1}</TableCell>
                  <TableCell className='max-w-[400px]'>{vendor.vendor_name || ""}</TableCell>
                  {criteriaColumns.map(([number]) => {
                    const answer = vendor.criteria.find((c) => c.criteria_number === number);
                    return (
                      <TableCell key={number} className='text-center'>
                        <input
                          type='checkbox'
                          checked={answer?.passed === true}
                          readOnly
                          className='w-5 h-5 cursor-not-allowed'
                        />
                      </TableCell>
                    );
                  })}
                  <TableCell className='text-center'>
                    <StatusBadge status={vendor.overall_status} />
                  </TableCell>
                </TableRow>
              ))}
              {technicalVendors.length === 0 && (
                <TableRow>
                  <TableCell colSpan={criteriaColumns.length + 3} className='text-center text-gray-500'>
                    No vendor submissions found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          {technicalVendors.length > 0 && criteriaColumns.length > 0 && (
            <ol className='mt-4 text-sm text-gray-600 list-decimal list-inside space-y-1'>
              {criteriaColumns.map(([number, name]) => (
                <li key={number} value={number}>{name}</li>
              ))}
            </ol>
          )}
        </div>

        {technicalVendors.length > 0 && (
          <div className="mt-6 grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg border">
              <div className="text-2xl font-bold text-green-700">{technicalCounts.passed}</div>
              <div className="text-sm text-green-600">Technical Passed</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg border">
              <div className="text-2xl font-bold text-red-700">{technicalCounts.failed}</div>
              <div className="text-sm text-red-600">Technical Failed</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg border">
              <div className="text-2xl font-bold text-yellow-700">{technicalCounts.pending}</div>
              <div className="text-sm text-yellow-600">Pending Technical</div>
            </div>
          </div>
        )}

        <div className='p-4 w-full h-[70px] flex justify-between items-center text-xl'>
          <h3 className='w-[250px] whitespace-nowrap text-red-500 font-medium'>
            STAGE 2- FINANCIAL PREQUALIFICATION SUMMARY
          </h3>
          <div className=' items-center justify-start ml-6'>
            <p className='font-semibold'>OVERALL ASSESSMENT STATUS</p>
          </div>
        </div>

        <div className='mt-8'>
          <Table>
            <TableHeader>
              <TableRow className='text-center'>
                <TableHead className='w-[50px] text-center'>S/N</TableHead>
                <TableHead className='w-[150px] text-center'>BIDDER NAME</TableHead>
                <TableHead className='text-center'>CRITERIA 1</TableHead>
                <TableHead className='w-[200px] text-center'>
                  OVERALL ASSESSMENT STATUS
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendors.map((vendor: any, index: number) => {
                const prequalification = Array.isArray(prequalifications) ?
                  prequalifications.find((pq: any) => pq.vendor === vendor?.vendor?.company_name) : null;

                return (
                  <TableRow className='text-start' key={index}>
                    <TableCell className='text-center'>{index + 1}</TableCell>
                    <TableCell className='max-w-[400px]'>
                      {vendor?.vendor?.company_name}
                    </TableCell>
                    {financialCriteria.map((criteria, idx) => (
                      <TableCell key={idx} className='text-center'>
                        <div className='max-w-[70px] ml-auto'>
                          <input
                            type='checkbox'
                            checked={!!didCriteriaPass(vendor, criteria, 'FINANCIAL')}
                            readOnly
                            className='w-5 h-5 cursor-not-allowed'
                          />
                        </div>
                      </TableCell>
                    ))}
                    <TableCell className='text-center'>
                      {prequalification?.overall_status ||
                        (vendor?.bid_details?.status === "PASSED" ? "QUALIFIED" :
                         vendor?.bid_details?.status === "FAIL" ? "DISQUALIFIED" : "PENDING")}
                    </TableCell>
                  </TableRow>
                );
              })}
              {vendors.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className='text-center text-gray-500'>
                    No vendor submissions found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
};

export default SummaryOfTechnicalPrequalification;
