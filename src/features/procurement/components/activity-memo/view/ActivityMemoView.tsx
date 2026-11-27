"use client";

import { useParams, useRouter } from "next/navigation";
import Card from "@/components/Card";
import { Button } from "@/components/ui/button";
import { Edit, Download, AlertCircle, Loader2, FileText } from 'lucide-react';
import { Icon } from "@iconify/react";
import { useGetActivityMemo } from "@/features/procurement/controllers/activityMemoController";
import { format } from "date-fns";
import { useState, useRef, useEffect } from "react";
import logoPng from "assets/imgs/logo.png";
import GoBack from "@/components/GoBack";
import ActivityMemoApprovalWorkflow from "@/features/procurement/components/activity-memo/ActivityMemoApprovalWorkflow";
import { useGetUserProfile } from "@/features/auth/controllers/userController";
import MemoSignOff from "@/features/procurement/components/activity-memo/MemoSignOff";
import { memoDisplay, amountInWords } from "@/features/procurement/utils/memoDisplay";
import MemoPeople from "@/features/procurement/components/activity-memo/MemoPeople";
import MemoBudgetCheck from "@/features/procurement/components/activity-memo/MemoBudgetCheck";
import MemoExpenseTable from "@/features/procurement/components/activity-memo/MemoExpenseTable";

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
      console.log("📋 Activity Memo Data:", memoData);
      console.log("📋 Through Details:", memoData.through_details);
      console.log("📋 Through IDs:", memoData.through);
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
        <div className="flex w-full items-center justify-between gap-6 bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200 shadow-sm print:hidden">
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
          <>
            {/* Memo Header */}
            <div className="bg-white border border-gray-200 rounded-lg p-8 page-break-avoid print:p-4 print:border-0">
              {/* Logo and Title */}
              <div className="flex items-center justify-between mb-8 print:mb-4">
                <img src={(logoPng as any).src || logoPng} alt="logo" width={120} />
                <div className="flex-1 text-center">
                  <h2 className="text-2xl font-bold text-gray-900 border-b-2 border-black pb-2 inline-block">Internal Memo</h2>
                </div>
                <div className="w-30"></div>
              </div>

              {/* Memo Header Information */}
              <div className="mb-6">
                <MemoPeople memo={memoData} />
              </div>

              {/* Budget Information */}
              <div className="grid grid-cols-2 gap-8 mb-6 text-sm">
                <div className="space-y-2">
                  <div><span className="font-semibold">Budget Line #:</span> {md.budgetLine}</div>
                  <div><span className="font-semibold">Module:</span> {md.module}</div>
                  <div><span className="font-semibold">Intervention:</span> {md.intervention}</div>
                  <div><span className="font-semibold">Cost Category:</span> {md.costCategory}</div>
                  <div><span className="font-semibold">Cost Grouping #:</span> {md.costGrouping}</div>
                </div>
                <div className="space-y-2">
                  <div><span className="font-semibold">FCO#:</span> {md.fco}</div>
                  <div><span className="font-semibold">Cost Input #:</span> {md.costInput}</div>
                  <div><span className="font-semibold">Funding Source:</span> {md.fundingSource}</div>
                  <div><span className="font-semibold">Activity:</span> {md.activity}</div>
                  {md.project && <div><span className="font-semibold">Project:</span> {md.project}</div>}
                </div>
              </div>

              {/* Date */}
              <div className="mb-6">
                <span className="font-semibold text-base">Date:</span>
                <span className="text-base ml-2">
                  {memoData.requested_date ? format(new Date(memoData.requested_date), "PP") : "N/A"}
                </span>
              </div>

              {/* Subject */}
              <div className="mb-6">
                <div className="font-semibold text-base">
                  Subject: <span className="font-normal">{memoData.subject || "Activity Memo Request"}</span>
                </div>
              </div>

              {/* Memo Content */}
              <div className="space-y-4 mb-8 text-justify leading-relaxed text-base">
                {memoData.comment ? (
                  <div dangerouslySetInnerHTML={{ __html: memoData.comment.replace(/\n/g, '<br />') }} />
                ) : (
                  <p>
                    To ensure smooth, efficient, and uninterrupted service delivery/program implementation, this request is submitted for approval to implement operational cost items as per the attached expense breakdown.
                  </p>
                )}

                <p className="mt-4">
                  This is therefore a request to approve the sum of{" "}
                  <span className="font-bold">{amountInWords(memoTotal)} (₦{memoTotal.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })})</span>{" "}
                  only to be charged to {md.budgetLineCode} for immediate procurement of listed items/execution of activities for effective operations in the state.
                </p>

                <p>Please, attached is the activity budget for your review and approval.</p>

                <p className="mt-3">Thank you.</p>
              </div>
            </div>
          </>
        </div>

        {/* Budget page (Programs/Finance): under the letter on screen, its own page in the PDF */}
        <div className={currentStage === 1 ? "mt-6" : "hidden print:block"}>
          <div className="bg-white border border-gray-200 rounded-lg p-8 print:p-4 print:border-0 print:break-before-page">
            <MemoBudgetCheck memo={memoData} />
          </div>
        </div>

        {/* Stage 2: Expense Breakdown Table (always in the printed/PDF copy, on its own page) */}
        <div className={currentStage === 2 ? "" : "hidden print:block print:break-before-page"}>
          <>
            <div className="bg-white border-2 border-black rounded-lg overflow-hidden print:border print:rounded-none">
              {/* Organization Header */}
              <div className="border-b-2 border-black p-4 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <img src={(logoPng as any).src || logoPng} alt="logo" width={120} />
                  <div className="text-right">
                    <h1 className="text-2xl font-bold text-gray-900">ACTIVITY MEMO</h1>
                  </div>
                </div>
                <div className="text-center border-t pt-3">
                  <h2 className="text-xl font-bold text-gray-900">Achieving Health Nigeria Initiative (AHNI)</h2>
                  <p className="text-xs text-gray-600 mt-1">No. 30 Anthony Enahoro Street, Utako District, Abuja, Nigeria</p>
                  <p className="text-xs text-gray-600">Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511 | Email: info@ahnigeria.org.ng</p>
                </div>
              </div>

              {/* Activity Header */}
              <div className="border-b border-black p-3 bg-blue-200">
                <div className="font-bold text-base">
                  Activity: {md.activity}
                </div>
              </div>

              {/* Request Details Table */}
              <table className="w-full border-collapse text-base">
                <tbody>
                  <tr className="border-b border-black">
                    <td className="border-r border-black p-4 bg-blue-100 font-semibold w-1/4">Request Date:</td>
                    <td className="p-4">
                      {memoData.requested_date ? format(new Date(memoData.requested_date), "PP") : "N/A"}
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="border-r border-black p-4 bg-blue-100 font-semibold">Location:</td>
                    <td className="p-4">{md.location}</td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="border-r border-black p-4 bg-blue-100 font-semibold">Duration:</td>
                    <td className="p-4">{md.period}</td>
                  </tr>
                  {md.project && (
                    <tr className="border-b border-black">
                      <td className="border-r border-black p-4 bg-blue-100 font-semibold">Project:</td>
                      <td className="p-4">{md.project}</td>
                    </tr>
                  )}
                  <tr className="border-b border-black">
                    <td className="border-r border-black p-4 bg-blue-100 font-semibold">FCO #:</td>
                    <td className="p-4">{md.fco}</td>
                  </tr>
                </tbody>
              </table>

              {/* Budget Information Grid */}
              <table className="w-full border-collapse text-base">
                <tbody>
                  <tr className="border-b border-black">
                    <td className="border-r border-black p-3 bg-blue-100 font-semibold w-1/2">
                      Budget Line #: {md.budgetLine}
                    </td>
                    <td className="p-3 bg-blue-100 font-semibold">
                      Module: {md.module}
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="border-r border-black p-3 bg-blue-100 font-semibold">
                      Intervention: {md.intervention}
                    </td>
                    <td className="p-3 bg-blue-100 font-semibold">
                      Cost Grouping #: {md.costGrouping}
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="border-r border-black p-3 bg-blue-100 font-semibold" colSpan={2}>
                      Cost Category: {md.costCategory}
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="border-r border-black p-3 bg-blue-100 font-semibold">
                      Cost Input #: {md.costInput}
                    </td>
                    <td className="p-3 bg-blue-100 font-semibold">
                      Funding Source: {md.fundingSource}
                    </td>
                  </tr>
                </tbody>
              </table>

              <MemoExpenseTable expenses={expensesData} />

              {/* Signature Section */}
              <MemoSignOff memo={memoData} />
            </div>
          </>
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