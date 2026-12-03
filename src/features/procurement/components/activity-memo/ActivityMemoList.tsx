"use client";
import { confirmDialog } from "@/components/ConfirmDialogHost";

import Card from "@/components/Card";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, CheckCircle, AlertCircle, Eye, FileText } from 'lucide-react';
import { Badge } from "@/components/ui/badge";
import { ColumnDef } from "@tanstack/react-table";
import DataTable from "@/components/Table/DataTable";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import IconButton from "@/components/IconButton";
import { useGetAllActivityMemos, ActivityMemo } from "@/features/procurement/controllers/activityMemoController";
import { useState } from "react";
import { format } from "date-fns";
import { ActivityMemoApprovalAPI } from "@/features/procurement/controllers/activityMemoApprovalController";
import { useGetUserProfile } from "@/features/auth/controllers/userController";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import logoPng from "assets/imgs/logo.png";
import MemoSignOff from "@/features/procurement/components/activity-memo/MemoSignOff";
import { memoDisplay, amountInWords } from "@/features/procurement/utils/memoDisplay";
import MemoPeople from "@/features/procurement/components/activity-memo/MemoPeople";
import MemoBudgetCheck from "@/features/procurement/components/activity-memo/MemoBudgetCheck";
import MemoExpenseTable from "@/features/procurement/components/activity-memo/MemoExpenseTable";

interface ActivityMemoListProps {
  status: 'pending' | 'approved';
}

const ActivityMemoList = ({ status }: ActivityMemoListProps) => {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedMemoForDetails, setSelectedMemoForDetails] = useState<ActivityMemo | null>(null);
  const md = memoDisplay(selectedMemoForDetails);
  const quickTotal =
    ((selectedMemoForDetails?.expenses || []) as any[]).reduce((sum: number, e: any) => sum + (Number(e?.total_cost) || 0), 0) ||
    Number((selectedMemoForDetails as any)?.activity_budget) || 0;
  const [activeTab, setActiveTab] = useState(0); // 0: Activity Memo, 1: Expense Table

  // Fetch activity memos from API
  const { data, isLoading, error, refetch } = useGetAllActivityMemos({
    page,
    size: 20,
    status: status === 'approved' ? 'APPROVED' : '',
  });

  // Get current user
  const { data: currentUser } = useGetUserProfile();

  // Check if user is admin/superuser or has admin role
  const isAdmin = currentUser?.data?.is_superuser ||
                 currentUser?.data?.is_staff ||
                 currentUser?.data?.roles?.some((role: any) =>
                   role.name?.toLowerCase().includes('admin') ||
                   role.name?.toLowerCase().includes('super')
                 );

  // Filter results based on tab selection and current user
  const filteredMemos = status === 'approved'
    ? (data?.data?.results || []).filter(memo => {
        // Debug logging commented to prevent render loops
        // console.log('📝 Activity Memo Debug (Approved):', {
        //   memoId: memo.id,
        //   memoStatus: memo.status,
        //   memoCreatedBy: memo.created_by,
        //   currentUserId: currentUser?.data?.id,
        //   statusMatch: memo.status === 'APPROVED',
        //   userMatch: (memo.created_by ?? (memo as any).created_by_details?.user_id) === currentUser?.data?.id
        // });

        // Check status match first
        const statusMatch = memo.status === 'APPROVED';

        // If admin, skip user filtering - show all approved memos
        // If not admin, only show memos created by current user
        const userMatch = isAdmin || (memo.created_by ?? (memo as any).created_by_details?.user_id) === currentUser?.data?.id;

        return statusMatch && userMatch;
      }) // Show APPROVED memos (all for admin, own for regular users)
    : (data?.data?.results || []).filter(memo => {
        // Debug logging commented to prevent render loops
        // console.log('📝 Activity Memo Debug (Pending):', {
        //   memoId: memo.id,
        //   memoStatus: memo.status,
        //   memoCreatedBy: memo.created_by,
        //   currentUserId: currentUser?.data?.id,
        //   statusMatch: memo.status === 'DRAFT' || memo.status === 'SUBMITTED',
        //   userMatch: (memo.created_by ?? (memo as any).created_by_details?.user_id) === currentUser?.data?.id
        // });

        // Check status match first - for 'pending' tab, show DRAFT and SUBMITTED memos
        const statusMatch = memo.status === 'DRAFT' || memo.status === 'SUBMITTED';

        // If admin, skip user filtering - show all pending memos
        // If not admin, only show memos created by current user
        const userMatch = isAdmin || (memo.created_by ?? (memo as any).created_by_details?.user_id) === currentUser?.data?.id;

        return statusMatch && userMatch;
      });

  // Helper function to check if user can approve
  const canUserApprove = (memo: any) => {
    if (!currentUser?.data?.id) return false;
    const userId = currentUser.data.id;

    // Can approve if user is the approver and status is REVIEWED
    return memo.status === 'REVIEWED' && memo.approved_by === userId;
  };

  // Helper function to check if user can review
  const canUserReview = (memo: any) => {
    if (!currentUser?.data?.id) return false;
    const userId = currentUser.data.id;

    // Can review if user is in reviewers list and status is PENDING
    return memo.status === 'PENDING' && memo.reviewed_by?.includes(userId);
  };

  // Handle quick approve
  const handleQuickApprove = async (memoId: string | undefined) => {
    if (!memoId) return;
    setProcessingId(memoId);
    try {
      await ActivityMemoApprovalAPI.approve(memoId);
      toast.success("Activity memo approved successfully!");
      refetch();
    } catch (error: any) {
      toast.error(`Failed to approve: ${error.message || 'Unknown error'}`);
    } finally {
      setProcessingId(null);
    }
  };

  // Handle quick review
  const handleQuickReview = async (memoId: string | undefined) => {
    if (!memoId) return;
    setProcessingId(memoId);
    try {
      await ActivityMemoApprovalAPI.review(memoId);
      toast.success("Activity memo reviewed successfully!");
      refetch();
    } catch (error: any) {
      toast.error(`Failed to review: ${error.message || 'Unknown error'}`);
    } finally {
      setProcessingId(null);
    }
  };

  // Handle delete
  const handleDelete = async (memoId: string | undefined) => {
    if (!memoId) return;

    // Confirm deletion
    if (!(await confirmDialog({ title: "Delete this activity memo?", description: "This action cannot be undone.", confirmText: "Delete", destructive: true }))) {
      return;
    }

    setProcessingId(memoId);
    try {
      await AxiosWithToken.delete(`procurements/purchase-request-memo/${memoId}/`);
      toast.success("Activity memo deleted successfully!");
      refetch();
    } catch (error: any) {
      toast.error(`Failed to delete: ${error.response?.data?.message || error.message || 'Unknown error'}`);
    } finally {
      setProcessingId(null);
    }
  };

  const columns: ColumnDef<ActivityMemo>[] = [
    {
      header: "Subject",
      accessorKey: "subject",
      size: 300,
      cell: ({ getValue }) => {
        const subject = getValue() as string;
        return subject || "No subject";
      },
    },
    {
      header: "Activity",
      accessorKey: "activity",
      size: 250,
      cell: ({ row }) => {
        const activityDetail = (row.original as any).activity_detail;
        if (activityDetail) {
          return activityDetail.name || activityDetail.code || "-";
        }
        return (row.original as any).activity || "-";
      },
    },
    {
      header: "Total Amount",
      id: "total_amount",
      cell: ({ row }) => {
        // Calculate total from expenses array
        const expenses = row.original.expenses || [];
        const total = expenses.reduce((sum, expense) => {
          // Ensure total_cost is a number
          const cost = typeof expense.total_cost === 'string'
            ? parseFloat(expense.total_cost)
            : (expense.total_cost || 0);
          return sum + (isNaN(cost) ? 0 : cost);
        }, 0);

        // Format with proper thousands separators and 2 decimal places
        return `₦${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      },
    },
    {
      header: "Requested Date",
      accessorKey: "requested_date",
      cell: ({ getValue }) => {
        const date = getValue() as string;
        try {
          return date ? format(new Date(date), "PP") : "N/A";
        } catch {
          return date || "N/A";
        }
      },
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: ({ row }) => {
        const statusValue = row.original.status || (status === 'approved' ? 'Approved' : 'Pending');
        const displayStatus = statusValue.charAt(0).toUpperCase() + statusValue.slice(1);

        return (
          <Badge
            className={
              statusValue.toLowerCase() === "approved"
                ? "bg-green-100 text-green-700 border-green-300"
                : "bg-yellow-100 text-yellow-700 border-yellow-300"
            }
          >
            {displayStatus}
          </Badge>
        );
      },
    },
    {
      header: "Actions",
      id: "actions",
      cell: ({ row }) => {
        const memo = row.original;
        const isProcessing = processingId === memo.id;
        const showReview = canUserReview(memo);
        const showApprove = canUserApprove(memo);

        return (
          <div className="flex items-center gap-2">
            {/* Review Button - only for reviewers when status is PENDING */}
            {showReview && (
              <button
                onClick={() => handleQuickReview(memo.id)}
                disabled={isProcessing}
                className="rounded-lg px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                title="Review this memo"
              >
                <CheckCircle size={16} />
                {isProcessing ? 'Processing...' : 'Review'}
              </button>
            )}

            {/* Approve Button - only for approvers when status is REVIEWED */}
            {showApprove && (
              <button
                onClick={() => handleQuickApprove(memo.id)}
                disabled={isProcessing}
                className="rounded-lg px-3 py-2 bg-green-500 hover:bg-green-600 text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                title="Approve this memo"
              >
                <CheckCircle size={16} />
                {isProcessing ? 'Processing...' : 'Approve'}
              </button>
            )}

            <button
              onClick={() => setSelectedMemoForDetails(memo)}
              className="rounded-lg px-2 py-2 bg-blue-500 hover:bg-blue-600 text-white"
              title="Quick View"
            >
              <Eye size={16} />
            </button>
            <button
              onClick={() =>
                router.push(`/dashboard/procurement/activity-memo/${memo.id}`)
              }
              className="rounded-lg px-2 py-2 bg-alternate-light hover:text-primary dark:text-black dark:hover:text-primary"
              title="View Full Memo"
            >
              <FileText size={16} />
            </button>
            <button
              onClick={() =>
                router.push(`/dashboard/procurement/activity-memo/${memo.id}/edit`)
              }
              className="rounded-lg px-2 py-2 bg-alternate-light hover:text-primary dark:text-black dark:hover:text-primary"
              title="Edit"
            >
              <Edit size={16} />
            </button>
            <button
              onClick={() => handleDelete(memo.id)}
              disabled={isProcessing}
              className="rounded-lg px-2 py-2 bg-alternate-light hover:text-red-600 dark:text-black dark:hover:text-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Delete"
            >
              <Trash2 size={16} />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-lg font-bold">
            {status === 'pending' ? 'Created Activity Memos' : 'Approved Activity Memos'}
          </h4>
          <p className="text-sm text-gray-600 mt-1">
            {status === 'pending'
              ? 'View and manage activity memos pending approval'
              : 'View all approved activity memos'}
          </p>
        </div>
        <Button
          onClick={() => router.push("/dashboard/procurement/activity-memo/create")}
          className="flex items-center gap-2"
        >
          <Plus size={20} />
          Create Activity Memo
        </Button>
      </div>

      {/* Error State */}
      {error && (
        <Card>
          <div className="p-6 text-center">
            <div className="text-red-600 mb-2">
              <AlertCircle size={16} />
            </div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Error Loading Activity Memos</h3>
            <p className="text-gray-600">{error.message || "Failed to load activity memos"}</p>
          </div>
        </Card>
      )}

      {/* Data Table */}
      {!error && (
        <Card>
          <DataTable
            data={filteredMemos}
            columns={columns}
            isLoading={isLoading}
            pagination={{
              total: data?.data?.paginator?.count || 0,
              pageSize: 20,
              onChange: setPage,
            }}
          />
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredMemos.length === 0 && (
        <Card>
          <div className="p-12 text-center">
            <div className="text-gray-400 mb-4">
              <FileText size={16} />
            </div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              No Activity Memos Found
            </h3>
            <p className="text-gray-600 mb-4">
              {status === 'pending'
                ? 'No pending activity memos. Create one to get started.'
                : 'No approved activity memos yet.'}
            </p>
            {status === 'pending' && (
              <Button
                onClick={() => router.push("/dashboard/procurement/activity-memo/create")}
                className="flex items-center gap-2 mx-auto"
              >
                <Plus size={20} />
                Create Activity Memo
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* Tabbed View Details Modal */}
      {selectedMemoForDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-7xl max-h-[95vh] overflow-y-auto m-4">
            {/* Modal Header */}
            <div className="p-4 border-b flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-4">
                <h2 className="text-lg font-semibold">Activity Memo Details</h2>
                <span className="text-sm text-gray-600">Subject: {selectedMemoForDetails.subject}</span>
              </div>
              <button
                onClick={() => {
                  setSelectedMemoForDetails(null);
                  setActiveTab(0);
                }}
                className="text-gray-500 hover:text-gray-700 text-2xl font-bold px-2"
              >
                ✕
              </button>
            </div>

            {/* Tab Navigation */}
            <div className="flex border-b bg-gray-50">
              {['Activity Memo', 'Expense Table'].map((tab, index) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(index)}
                  className={`px-6 py-3 font-medium text-sm transition-colors ${
                    activeTab === index
                      ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="relative">
              <div id="tab-content" className="p-8 bg-white min-h-[600px]">
                {/* Activity Memo Tab - Internal Memo Format */}
                {activeTab === 0 && (
                  <div>
                    {/* AHNi Header with Logo */}
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 border border-black flex items-center justify-center">
                          <img
                            src={(logoPng as any).src || logoPng}
                            alt="AHNi Logo"
                            className="w-12 h-12 object-contain"
                          />
                        </div>
                        <div>
                          <h1 className="text-base font-bold">Achieving Health Nigeria Initiative</h1>
                        </div>
                      </div>
                      <div className="text-right">
                        <h2 className="text-lg font-bold">Internal Memo</h2>
                      </div>
                    </div>

                    {/* Memo Content */}
                    <div className="space-y-4">
                      {/* To / Through / From */}
                      <MemoPeople memo={selectedMemoForDetails} />

                      {/* Budget and Administrative Details */}
                      <div className="grid grid-cols-2 gap-8 mt-6">
                        <div className="space-y-2">
                          <div className="flex gap-4">
                            <span className="font-bold">Budget Line #:</span>
                            <span>{md.budgetLine}</span>
                          </div>
                          <div className="flex gap-4">
                            <span className="font-bold">Module:</span>
                            <span>{md.module}</span>
                          </div>
                          <div className="flex gap-4">
                            <span className="font-bold">Intervention:</span>
                            <span>{md.intervention}</span>
                          </div>
                          <div className="flex gap-4">
                            <span className="font-bold">Cost Category:</span>
                            <span>{md.costCategory}</span>
                          </div>
                          <div className="flex gap-4">
                            <span className="font-bold">Cost Grouping #:</span>
                            <span>{md.costGrouping}</span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex gap-4">
                            <span className="font-bold">FCO#:</span>
                            <span>{md.fco}</span>
                          </div>
                          <div className="flex gap-4">
                            <span className="font-bold">Cost Input #:</span>
                            <span>{md.costInput}</span>
                          </div>
                          <div className="flex gap-4">
                            <span className="font-bold">Funding Source:</span>
                            <span>{md.fundingSource}</span>
                          </div>
                          <div className="flex gap-4">
                            <span className="font-bold">Activity:</span>
                            <span>{md.activity}</span>
                          </div>
                        </div>
                      </div>

                      {/* Date and Subject */}
                      <div className="mt-6">
                        <div className="flex gap-4 mb-4">
                          <span className="font-bold">Date:</span>
                          <span>{selectedMemoForDetails.requested_date}</span>
                        </div>
                        <div className="flex gap-4 mb-6">
                          <span className="font-bold">Subject:</span>
                          <span className="underline">{selectedMemoForDetails.subject}</span>
                        </div>
                      </div>

                      {/* Main Content */}
                      <div className="mt-6 leading-relaxed text-justify">
                        <p>{selectedMemoForDetails.comment || `
                          This memo seeks approval for the procurement implementation of activities under the ${md.activity}.
                          The activities are requesting approval to implement operational activities as approved in budget line ${
                            md.budgetLineCode
                          } for effective operations in the state for the current reporting period.
                        `}</p>

                        <p className="mt-4">
                          This is therefore a request to approve the sum of{" "}
                          <strong>{amountInWords(quickTotal)} (₦{quickTotal.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })})</strong>{" "}
                          only to be charged to {md.budgetLineCode} for immediate procurement of listed items/execution of activities for effective operations in the state.
                        </p>

                        <p className="mt-4">
                          Please, attached is the activity budget for your review and approval.
                        </p>

                        <p className="mt-4">Thank you.</p>
                      </div>
                    </div>

                    {/* Budget page (Programs/Finance) */}
                    <div className="mt-8 pt-6 border-t border-gray-300 print:break-before-page">
                      <MemoBudgetCheck memo={selectedMemoForDetails} />
                    </div>
                  </div>
                )}

                {/* Expense Table Tab - AHNi Activity Expense Sheet Format */}
                {activeTab === 1 && (
                  <div>
                    {/* AHNi Header with proper layout */}
                    <div className="border border-black p-4 mb-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-4">
                          <img src={(logoPng as any).src || logoPng} alt="AHNi" className="h-12 w-auto" />
                          <div>
                            <h1 className="text-sm font-bold">Achieving Health Nigeria Initiative</h1>
                          </div>
                        </div>
                      </div>

                      {/* Activity Header */}
                      <div className="bg-blue-200 p-2 text-center font-bold text-sm mb-4">
                        Activity: {md.activity}
                      </div>

                      {/* Request Details Grid */}
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="space-y-2">
                          <div className="flex">
                            <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Request Date:</span>
                            <span className="flex-1 p-1 border border-black">{selectedMemoForDetails.requested_date || 'N/A'}</span>
                          </div>
                          <div className="flex">
                            <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Location:</span>
                            <span className="flex-1 p-1 border border-black">{md.location}</span>
                          </div>
                          <div className="flex">
                            <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Duration:</span>
                            <span className="flex-1 p-1 border border-black">{md.period}</span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex">
                            <span className="w-24 font-bold bg-gray-200 p-1 border border-black">FCO #:</span>
                            <span className="flex-1 p-1 border border-black">{md.fco}</span>
                          </div>
                          <div className="flex">
                            <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Module:</span>
                            <span className="flex-1 p-1 border border-black">{md.module}</span>
                          </div>
                          <div className="flex">
                            <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Budget Line #:</span>
                            <span className="flex-1 p-1 border border-black">{md.budgetLine}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm mt-2">
                        <div className="flex">
                          <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Cost Input #:</span>
                          <span className="flex-1 p-1 border border-black">{md.costInput}</span>
                        </div>
                        <div className="flex">
                          <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Funding Source:</span>
                          <span className="flex-1 p-1 border border-black">{md.fundingSource}</span>
                        </div>
                        <div className="flex">
                          <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Cost Grouping #:</span>
                          <span className="flex-1 p-1 border border-black">{md.costGrouping}</span>
                        </div>
                        <div className="flex">
                          <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Intervention:</span>
                          <span className="flex-1 p-1 border border-black">{md.intervention}</span>
                        </div>
                        <div className="flex">
                          <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Cost Category:</span>
                          <span className="flex-1 p-1 border border-black">{md.costCategory}</span>
                        </div>
                        {md.project && (
                          <div className="flex col-span-2">
                            <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Project:</span>
                            <span className="flex-1 p-1 border border-black">{md.project}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <MemoExpenseTable expenses={(selectedMemoForDetails.expenses || []) as any[]} />

                    {/* Signature Section */}
                    <div className="mt-6 border border-black"><MemoSignOff memo={selectedMemoForDetails} /></div>
                  </div>
                )}
              </div>

              {/* Navigation and Action Buttons */}
              <div className="flex items-center justify-between p-4 border-t bg-gray-50">
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => setActiveTab(Math.max(0, activeTab - 1))}
                    disabled={activeTab === 0}
                    variant="outline"
                    size="sm"
                  >
                    ← Previous
                  </Button>
                  <Button
                    onClick={() => setActiveTab(Math.min(1, activeTab + 1))}
                    disabled={activeTab === 1}
                    variant="outline"
                    size="sm"
                  >
                    Next →
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => {
                      const content = document.getElementById('tab-content');
                      if (content) {
                        const printWindow = window.open('', '_blank');
                        if (printWindow) {
                          // Same styles and base URL as the app, so the layout, borders and logo print as on screen.
                          const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
                            .map((node) => node.outerHTML)
                            .join('');
                          printWindow.document.write(`
                            <html>
                              <head>
                                <title>Activity Memo</title>
                                <base href="${window.location.origin}/" />
                                ${styles}
                                <style>
                                  @page { size: A4 portrait; margin: 1cm; }
                                  body { background: white; margin: 0; }
                                  button { display: none !important; }
                                </style>
                              </head>
                              <body><div style="padding: 16px">${content.innerHTML}</div></body>
                            </html>
                          `);
                          printWindow.document.close();
                          printWindow.onload = () => {
                            printWindow.focus();
                            printWindow.print();
                          };
                        }
                      }
                    }}
                    variant="outline"
                    size="sm"
                  >
                    🖨️ Print
                  </Button>
                  <Button
                    onClick={() => {
                      const content = document.getElementById('tab-content');
                      if (content) {
                        const link = document.createElement('a');
                        const file = new Blob([`
                          <html>
                            <head>
                              <title>Document</title>
                              <style>
                                body { font-family: Arial, sans-serif; margin: 20px; }
                                table { border-collapse: collapse; width: 100%; }
                                th, td { border: 1px solid black; padding: 8px; text-align: left; }
                                .text-center { text-align: center; }
                                .font-bold { font-weight: bold; }
                                .underline { text-decoration: underline; }
                                .border-b { border-bottom: 1px solid black; }
                                .bg-gray-50 { background-color: #f9fafb; }
                                .bg-gray-100 { background-color: #f3f4f6; }
                              </style>
                            </head>
                            <body>${content.innerHTML}</body>
                          </html>
                        `], { type: 'text/html' });
                        link.href = URL.createObjectURL(file);
                        link.download = `${['Activity_Memo', 'Expense_Table'][activeTab]}_${selectedMemoForDetails.subject}.html`;
                        link.click();
                      }
                    }}
                    variant="outline"
                    size="sm"
                  >
                    💾 Download
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActivityMemoList;