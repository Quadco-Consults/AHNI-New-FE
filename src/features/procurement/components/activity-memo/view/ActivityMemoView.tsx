"use client";

import { useParams, useRouter } from "next/navigation";
import Card from "@/components/Card";
import { Button } from "@/components/ui/button";
import { Edit, Download, AlertCircle, Loader2, FileText } from 'lucide-react';
import { useGetActivityMemo } from "@/features/procurement/controllers/activityMemoController";
import { useState, useRef, useEffect, type ReactNode } from "react";
import GoBack from "@/components/GoBack";
import ActivityMemoApprovalWorkflow from "@/features/procurement/components/activity-memo/ActivityMemoApprovalWorkflow";
import { useGetUserProfile } from "@/features/auth/controllers/userController";
import MemoSignOff from "@/features/procurement/components/activity-memo/MemoSignOff";
import { memoDisplay, amountInWords } from "@/features/procurement/utils/memoDisplay";
import MemoPeople from "@/features/procurement/components/activity-memo/MemoPeople";
import MemoBudgetCheck from "@/features/procurement/components/activity-memo/MemoBudgetCheck";
import MemoExpenseTable from "@/features/procurement/components/activity-memo/MemoExpenseTable";
import {
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  docDate,
  docMoney,
} from "@/components/documents/DocumentShell";

const ActivityMemoView = () => {
  const params = useParams();
  const router = useRouter();
  const memoId = params?.id as string;
  const printRef = useRef<HTMLDivElement>(null);

  const { data: memoData, isLoading, error, refetch } = useGetActivityMemo(memoId);
  const md = memoDisplay(memoData);
  const { data: currentUser } = useGetUserProfile();

  // Debug: Log memo data to see structure
  useEffect(() => {
    if (memoData) {
      console.log("Activity Memo Data:", memoData);
      console.log("Through Details:", memoData.through_details);
      console.log("Through IDs:", memoData.through);
    }
  }, [memoData]);

  const [currentStage, setCurrentStage] = useState(1); // 1 = Memo, 2 = Expense Breakdown, 3 = Approval Workflow

  // Download as PDF function
  const handleDownloadPDF = () => {
    if (printRef.current) {
      window.print();
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 size={16} />
          <p className="text-gray-600">Loading activity memo...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-md">
          <div className="p-6 text-center">
            <AlertCircle size={16} />
            <h3 className="text-lg font-semibold mb-2">Error Loading Activity Memo</h3>
            <p className="text-gray-600 mb-4">{error.message}</p>
            <Button onClick={() => router.back()}>Go Back</Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!memoData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-md">
          <div className="p-6 text-center">
            <FileText size={16} />
            <h3 className="text-lg font-semibold mb-2">Activity Memo Not Found</h3>
            <p className="text-gray-600 mb-4">The requested activity memo could not be found.</p>
            <Button onClick={() => router.back()}>Go Back</Button>
          </div>
        </Card>
      </div>
    );
  }

  const expensesData = memoData.expenses || [];
  const linesTotal = expensesData.reduce((sum: number, e: any) => sum + (Number(e?.total_cost) || 0), 0);
  const memoTotal = linesTotal || Number(memoData.activity_budget) || 0;
  return (
    <div className="bg-white p-6 max-w-7xl mx-auto print:p-0 print:max-w-full">
      {/* Back Button and Download Button - Hidden on Print */}
      <div className="mb-6 flex items-center justify-between print:hidden">
        <GoBack />
        <div className="flex items-center gap-2">
          {(() => {
            // An approved memo's procurement items are bought through a purchase request.
            const memo: any = (memoData as any)?.data ?? memoData;
            const toBuy = (memo?.expenses || []).filter((e: any) => e?.is_procurement !== false);
            if (memo?.status !== "APPROVED" || !toBuy.length) return null;
            return (
              <Button onClick={() => router.push(`/dashboard/procurement/purchase-request/create?request=${memoId}`)}>
                Create Purchase Request ({toBuy.length} item{toBuy.length > 1 ? "s" : ""})
              </Button>
            );
          })()}
          <Button
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
          >
            <Download size={16} />
            Download PDF
          </Button>
        </div>
      </div>

      <section className="min-h-screen space-y-8 print:space-y-4 print:min-h-0">
        {/* Stage Navigation - Hidden on Print */}
        <div className="flex w-full items-center justify-between gap-6 bg-white p-4 rounded-lg border border-gray-200 print:hidden">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-base font-semibold ${
                currentStage === 1 ? 'bg-blue-500 text-white' : 'bg-blue-200 text-blue-700'
              }`}>
                1
              </div>
              <span className={`text-base font-medium ${currentStage === 1 ? 'text-blue-700' : 'text-gray-500'}`}>
                Activity Memo
              </span>
            </div>

            <div className="w-12 h-0.5 bg-gray-300"></div>

            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-base font-semibold ${
                currentStage === 2 ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                2
              </div>
              <span className={`text-base font-medium ${currentStage === 2 ? 'text-blue-700' : 'text-gray-500'}`}>
                Expense Breakdown
              </span>
            </div>

            <div className="w-12 h-0.5 bg-gray-300"></div>

            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-base font-semibold ${
                currentStage === 3 ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                3
              </div>
              <span className={`text-base font-medium ${currentStage === 3 ? 'text-blue-700' : 'text-gray-500'}`}>
                Approval Workflow
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Stage Navigation Buttons */}
            {currentStage === 1 && (
              <Button
                onClick={() => setCurrentStage(2)}
                className="flex gap-2 bg-blue-600 hover:bg-blue-700 px-4 py-2"
              >
                Next: View Expenses →
              </Button>
            )}

            {currentStage === 2 && (
              <>
                <Button
                  onClick={() => setCurrentStage(1)}
                  variant="outline"
                  className="flex gap-2 border-blue-300 text-blue-600 hover:bg-blue-50 px-4 py-2"
                >
                  ← Previous: View Memo
                </Button>
                <Button
                  onClick={() => setCurrentStage(3)}
                  className="flex gap-2 bg-blue-600 hover:bg-blue-700 px-4 py-2"
                >
                  Next: Approval Workflow →
                </Button>
              </>
            )}

            {currentStage === 3 && (
              <Button
                onClick={() => setCurrentStage(2)}
                variant="outline"
                className="flex gap-2 border-blue-300 text-blue-600 hover:bg-blue-50 px-4 py-2"
              >
                ← Previous: View Expenses
              </Button>
            )}

            <Button
              onClick={() => router.push(`/dashboard/procurement/activity-memo/${memoId}/edit`)}
              variant="outline"
            >
              <Edit size={16} />
              Edit
            </Button>
          </div>
        </div>

        {/* Printable Content */}
        <div ref={printRef}>
        {/* Stage 1: Internal Memo Format (always in the printed/PDF copy) */}
        <div className={currentStage === 1 ? "" : "hidden print:block"}>
          <DocumentPage>
            <DocumentHeader title="Internal Memo" reference={memoData.ref_number} date={memoData.requested_date} />

            <MemoPeople memo={memoData} />

            <DocSection title="Charged to">
              <DocFields
                rows={[
                  ["Budget line #", md.budgetLine],
                  ["FCO #", md.fco],
                  ["Module", md.module],
                  ["Cost input #", md.costInput],
                  ["Intervention", md.intervention],
                  ["Funding source", md.fundingSource],
                  ["Cost category", md.costCategory],
                  ["Activity", md.activity],
                  ["Cost grouping #", md.costGrouping],
                  ...(md.project ? [["Project", md.project] as [ReactNode, ReactNode]] : []),
                ]}
              />
            </DocSection>

            <p className="mt-5"><span className="font-bold">Date:</span> {memoData.requested_date ? docDate(memoData.requested_date) : "N/A"}</p>
            <p className="mt-1"><span className="font-bold">Subject:</span> {memoData.subject || "Activity Memo Request"}</p>

            {/* Memo Content */}
            <div className="mt-4 space-y-3 text-justify leading-relaxed">
              {memoData.comment ? (
                <div dangerouslySetInnerHTML={{ __html: memoData.comment.replace(/\n/g, '<br />') }} />
              ) : (
                <p>
                  To ensure smooth, efficient, and uninterrupted service delivery/program implementation, this request is submitted for approval to implement operational cost items as per the attached expense breakdown.
                </p>
              )}
              <p>
                This is therefore a request to approve the sum of{" "}
                <span className="font-bold">{amountInWords(memoTotal)} (NGN {docMoney(memoTotal)})</span>{" "}
                only to be charged to {md.budgetLineCode} for immediate procurement of listed items/execution of activities for effective operations in the state.
              </p>
              <p>Please, attached is the activity budget for your review and approval.</p>
              <p>Thank you.</p>
            </div>
          </DocumentPage>
        </div>

        {/* Budget page (Programs/Finance): under the letter on screen, its own page in the PDF */}
        <div className={currentStage === 1 ? "mt-6" : "hidden print:block"}>
          <DocumentPage className="print:break-before-page">
            <MemoBudgetCheck memo={memoData} />
          </DocumentPage>
        </div>

        {/* Stage 2: Expense Breakdown Table (always in the printed/PDF copy, on its own page) */}
        <div className={currentStage === 2 ? "" : "hidden print:block print:break-before-page"}>
          <DocumentPage wide>
            <DocumentHeader
              title="Activity Memo"
              subtitle={`Activity: ${md.activity}`}
              reference={memoData.ref_number}
              date={memoData.requested_date}
            />
            <p className="-mt-3 mb-3 text-center text-[12px]">Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511 | Email: info@ahnigeria.org.ng</p>

            <DocFields
              rows={[
                ["Request date", memoData.requested_date ? docDate(memoData.requested_date) : "N/A"],
                ["Location", md.location],
                ["Duration", md.period],
                ...(md.project ? [["Project", md.project] as [ReactNode, ReactNode]] : []),
              ]}
            />

            <DocSection title="Charged to">
              <DocFields
                rows={[
                  ["FCO #", md.fco],
                  ["Budget line #", md.budgetLine],
                  ["Module", md.module],
                  ["Intervention", md.intervention],
                  ["Cost grouping #", md.costGrouping],
                  ["Cost category", md.costCategory],
                  ["Cost input #", md.costInput],
                  ["Funding source", md.fundingSource],
                ]}
              />
            </DocSection>

            <DocSection>
              <MemoExpenseTable expenses={expensesData} />
            </DocSection>

            {/* Signature Section */}
            <div className="mt-6 border border-black">
              <MemoSignOff memo={memoData} />
            </div>
            <DocumentFooter />
          </DocumentPage>
        </div>

        {/* Stage 3: Approval Workflow (interactive; not part of the printed memo) */}
        {currentStage === 3 && memoData && (
          <div className="bg-white p-6 rounded-lg print:hidden">
            <ActivityMemoApprovalWorkflow
              activityMemoData={{ data: memoData }}
              currentUser={currentUser}
              activityMemoId={memoId}
              onStatusUpdate={() => refetch()}
            />
          </div>
        )}
        </div> {/* End of printable content */}
      </section>
    </div>
  );
};

export default ActivityMemoView;