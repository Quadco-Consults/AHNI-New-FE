import Link from "next/link";
import Card from "@/components/Card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import SearchIcon from "@/components/icons/SearchIcon";
import FilterIcon from "@/components/icons/FilterIcon";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import { RouteEnum } from "@/constants/RouterConstants";
import EyeIcon from "@/components/icons/EyeIcon";
import DeleteIcon from "@/components/icons/DeleteIcon";
import { ColumnDef } from "@tanstack/react-table";
import DataTable from "@/components/Table/DataTable";
import { useGetPurchaseRequests, useDeletePurchaseRequest } from "@/features/procurement/controllers/purchaseRequestController";
import { PurchaseRequestResultsData } from "definitions/procurement-types/purchase-request";
import { toast } from "sonner";
import { useAppDispatch } from "@/hooks/useStore";
import { openDialog } from "@/store/ui";
import { DialogType } from "@/constants/dialogs";
import PencilIcon from "@/components/icons/PencilIcon";
import ApprovalWorkflow from "./ApprovalWorkflow";
import ApprovalHistory from "./ApprovalHistory";
import { useGetUserProfile } from "@/features/auth/controllers/userController";
import { useGetActivityMemo, useGetAllActivityMemos } from "@/features/procurement/controllers/activityMemoController";
import React, { useState } from "react";
import logoPng from "assets/imgs/logo.png";
import MemoSignOff from "@/features/procurement/components/activity-memo/MemoSignOff";
import { memoDisplay, personLabel, amountInWords } from "@/features/procurement/utils/memoDisplay";
import MemoPeople from "@/features/procurement/components/activity-memo/MemoPeople";
import MemoBudgetCheck from "@/features/procurement/components/activity-memo/MemoBudgetCheck";
import MemoExpenseTable from "@/features/procurement/components/activity-memo/MemoExpenseTable";
import { groupPrItems } from "@/features/procurement/utils/prItemGroups";

function PurchaseRequest({
  status = "pending",
}: {
  status: "pending" | "approved";
}) {
  const dispatch = useAppDispatch();
  const [selectedPR, setSelectedPR] = useState<PurchaseRequestResultsData | null>(null);
  const [selectedPRForDetails, setSelectedPRForDetails] = useState<PurchaseRequestResultsData | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState(0); // 0: Activity Memo, 1: Expense Table, 2: Purchase Request
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isLoading, refetch } = useGetPurchaseRequests({ search: searchQuery });
  const { data: currentUser } = useGetUserProfile();

  // Utility function to format currency with commas
  const formatCurrency = (value: string | number | null | undefined): string => {
    if (!value) return '0.00';
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numValue)) return '0.00';
    return numValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // Handle status updates from approval workflow
  const handleStatusUpdate = () => {
    refetch();
    setRefreshKey(prev => prev + 1);
  };

  // Get activity memo data for selected PR (for approval workflow)
  const activityMemoId = selectedPR?.request_memo;
  const isValidActivityMemoId = activityMemoId && activityMemoId !== 'undefined' && activityMemoId.trim().length > 0;
  const { data: activityMemoData } = useGetActivityMemo(activityMemoId as string, !!isValidActivityMemoId);

  // Get activity memo data for selected PR details view
  // Try multiple possible field names for activity memo ID
  const detailsActivityMemoId = selectedPRForDetails?.request_memo || selectedPRForDetails?.activity_memo || selectedPRForDetails?.memo_id;
  const isValidDetailsActivityMemoId = detailsActivityMemoId &&
    detailsActivityMemoId !== 'undefined' &&
    detailsActivityMemoId !== 'null' &&
    detailsActivityMemoId.toString().trim().length > 0;
  const { data: detailsActivityMemoData, isLoading: isLoadingActivityMemo, error: activityMemoError } = useGetActivityMemo(detailsActivityMemoId as string, !!isValidDetailsActivityMemoId);
  const md = memoDisplay(detailsActivityMemoData);
  const memoTotal =
    (((detailsActivityMemoData as any)?.expenses || []) as any[]).reduce((sum: number, e: any) => sum + (Number(e?.total_cost) || 0), 0) ||
    Number((detailsActivityMemoData as any)?.activity_budget) || 0;
  const prTotal = ((selectedPRForDetails?.items || []) as any[]).reduce(
    (sum: number, item: any) => sum + (parseFloat(item?.sub_total_amount?.toString() || item?.amount?.toString() || "0") || 0), 0);

  // Also get all activity memos to see what's available in the system (for debugging)
  const { data: allActivityMemos } = useGetAllActivityMemos({ size: 5 });


  // Filter and sort results based on status and current user
  const filteredAndSortedResults = data?.data?.results
    ?.slice()
    .filter((item) => {
      // Check if user is admin/superuser or has admin role
      const isAdmin = currentUser?.data?.is_superuser ||
                     currentUser?.data?.is_staff ||
                     currentUser?.data?.roles?.some((role: any) =>
                       role.name?.toLowerCase().includes('admin') ||
                       role.name?.toLowerCase().includes('super')
                     );

      // If user is admin, skip user filtering - show all data
      // If not admin, only show items requested by current user
      if (!isAdmin) {
        // requested_by comes as the user's id (or, from some endpoints, an object)
        const requester: any = item.requested_by;
        const isUserRequested = (typeof requester === "object" ? requester?.id : requester) === currentUser?.data?.id;
        if (!isUserRequested) return false;
      }

      // Then filter by status
      if (status === "pending") {
        // Show pending, under_review, review, or any non-approved status
        return !item.status || item.status.toLowerCase() !== 'approved';
      } else if (status === "approved") {
        // Show only approved requests
        return item.status && item.status.toLowerCase() === 'approved';
      }
      return true; // fallback to show all
    })
    .sort(
      (a, b) =>
        new Date(b.created_datetime).getTime() -
        new Date(a.created_datetime).getTime()
    );

  const columns: ColumnDef<PurchaseRequestResultsData>[] = [
    {
      header: "Purchase Request Number",
      accessorKey: "ref_number",
      size: 250,
    },
    {
      header: "Requesting dept",
      accessorKey: "requesting_department",
      size: 250,
      cell: ({ row }) => (
        <div className=''>
          <p>{row.original?.requesting_department_detail?.name}</p>
        </div>
      ),
    },
    {
      header: "Date of Request",
      accessorKey: "date_of_request",
      size: 150,
    },
    {
      header: "Required Date",
      accessorKey: "date_required",
      size: 150,
    },

    {
      header: "Deliver to",
      accessorKey: "location",
      size: 250,
      cell: ({ row }) => (
        <div className=''>
          <p>{row.original?.location_detail?.name}</p>
        </div>
      ),
    },
    {
      header: "Total Amount",
      accessorKey: "total_cost",
      size: 150,
      cell: ({ row }) => {
        const totalAmount = row.original.items.reduce(
          // @ts-ignore
          (sum, item) => sum + parseFloat(item.amount || "0"),
          0
        );

        return <div> ₦{totalAmount?.toLocaleString()}.00</div>;
      },
    },
    {
      header: "Status",
      accessorKey: "status",
      size: 150,
      cell: ({ row }) => {
        const getStatusColor = (status: string) => {
          switch (status?.toLowerCase()) {
            case 'approved':
              return 'bg-green-100 text-green-800 border-green-200';
            case 'rejected':
              return 'bg-red-100 text-red-800 border-red-200';
            case 'pending':
              return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'under_review':
            case 'review':
              return 'bg-blue-100 text-blue-800 border-blue-200';
            default:
              return 'bg-gray-100 text-gray-800 border-gray-200';
          }
        };

        const status = row.original.status || 'pending';
        const displayStatus = status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');

        return (
          <div className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(status)}`}>
            {displayStatus}
          </div>
        );
      },
    },
    {
      header: "Assigned To",
      accessorKey: "assigned_to",
      size: 200,
      cell: ({ row }) => {
        // Only show for approved requests
        if (row.original.status?.toLowerCase() !== 'approved') {
          return <span className="text-gray-400 text-xs">N/A</span>;
        }

        if (!row.original.assigned_to) {
          return (
            <div className="inline-flex px-2 py-1 text-xs rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              Unassigned
            </div>
          );
        }

        const assignedUser = row.original.assigned_to_detail;
        if (assignedUser) {
          return (
            <div className="flex flex-col">
              <span className="text-sm font-medium">{assignedUser.name}</span>
              {assignedUser.position && assignedUser.position !== 'N/A' && (
                <span className="text-xs text-gray-500">{assignedUser.position}</span>
              )}
            </div>
          );
        }

        // Fallback if detail not available
        return (
          <div className="inline-flex px-2 py-1 text-xs rounded-full bg-green-50 text-green-700 border border-green-200">
            Assigned
          </div>
        );
      },
    },
    {
      header: "Actions",
      id: "actions",
      cell: ({ row }) => <ActionListAction data={row.original} />,
    },
  ];

  const ActionListAction = ({ data }: any) => {
    const { deletePurchaseRequest } = useDeletePurchaseRequest(data?.id);

    const deletePurchaseRequestHandler = async () => {
      try {
        deletePurchaseRequest();
        toast.success("Document successfully deleted.");
      } catch (error) {
        toast.error("Something went wrong");
      }
    };

    // Check if this is an approved PR
    const isApproved = data?.status?.toLowerCase() === 'approved';

    return (
      <div className='flex items-center gap-2'>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant='ghost' className='flex gap-2 py-6'>
              <MoreOptionsHorizontalIcon />
            </Button>
          </PopoverTrigger>
          <PopoverContent className=' w-fit'>
            <div className='flex flex-col items-start justify-between gap-1'>
              {/* View Details - Always first for both tabs */}
              <Button
                className='flex w-full items-center justify-start gap-2'
                variant='ghost'
                onClick={() => setSelectedPRForDetails(data)}
              >
                <EyeIcon />
                View Details
              </Button>

              {/* View Activity Memo - Navigate to dedicated page */}
              {data?.request_memo && (
                <Link
                  href={`/dashboard/procurement/activity-memo/${data.request_memo}`}
                >
                  <Button
                    className='flex w-full items-center justify-start gap-2'
                    variant='ghost'
                  >
                    <EyeIcon />
                    View Activity Memo
                  </Button>
                </Link>
              )}

              {/* View Purchase Request - Navigate to dedicated page */}
              <Link
                href={`/dashboard/procurement/purchase-request/${data?.id}/details`}
              >
                <Button
                  className='flex w-full items-center justify-start gap-2'
                  variant='ghost'
                >
                  <EyeIcon />
                  View Purchase Request
                </Button>
              </Link>

              {/* For Pending PR Tab: Show Approval Flow */}
              {!isApproved && (
                <Button
                  className='flex w-full items-center justify-start gap-2'
                  variant='ghost'
                  onClick={() => setSelectedPR(data)}
                >
                  <EyeIcon />
                  Approval Flow
                </Button>
              )}

              {/* For Approved PR Tab: Show Assign To */}
              {isApproved && (
                <Button
                  className='flex w-full items-center justify-start gap-2'
                  variant='ghost'
                  onClick={() => {
                    dispatch(
                      openDialog({
                        type: DialogType.AssignPurchaseRequestModal,
                        dialogProps: { id: data?.id, assignedTo: data?.assigned_to },
                      })
                    );
                  }}
                >
                  Assign To
                </Button>
              )}

              {/* Edit - Always available for both tabs */}
              <Link
                href={`/dashboard/procurement/purchase-request/${data?.id}/edit`}
              >
                <Button
                  className='w-full flex items-center justify-start gap-2'
                  variant='ghost'
                >
                  <PencilIcon />
                  Edit
                </Button>
              </Link>

              {/* Delete - Always last for both tabs */}
              <Button
                className='flex w-full items-center justify-start gap-2'
                variant='ghost'
                onClick={deletePurchaseRequestHandler}
              >
                <DeleteIcon />
                Delete
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    );
  };

  // Get counts for display
  const totalCount = data?.data?.results?.length || 0;
  const currentTabCount = filteredAndSortedResults?.length || 0;


  return (
    <section className='min-h-screen space-y-8'>
      <div className='flex w-full items-center justify-between gap-4'>
        <div className='flex items-center gap-4'>
          <h2 className='text-lg font-semibold'>
            {status === 'pending' ? 'Pending Purchase Requests' : 'Approved Purchase Requests'}
          </h2>
          <span className='px-3 py-1 text-sm bg-gray-100 rounded-full'>
            {currentTabCount} item{currentTabCount !== 1 ? 's' : ''}
          </span>
        </div>
        <div className='flex gap-3'>
          <Link className='w-fit' href="/dashboard/procurement/purchase-request/create">
            <Button className='flex gap-2 py-6' variant='outline'>
              <AddSquareIcon />
              Create Purchase Request
            </Button>
          </Link>
          <Link className='w-fit' href="/dashboard/procurement/activity-memo/create?with_pr=1">
            <Button className='flex gap-2 py-6'>
              <AddSquareIcon />
              Create with Activity Memo
            </Button>
          </Link>
        </div>
      </div>
      <Card className='space-y-5'>
        <div className='flex items-center justify-start gap-2'>
          <span className='flex w-1/3 items-center rounded-lg border px-2 py-2'>
            <SearchIcon />
            <input
              placeholder='Search'
              type='text'
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className='ml-2 h-6 w-full border-none bg-none outline-none focus:outline-none'
            />
          </span>
          <Button className='shadow-sm' variant='ghost'>
            <FilterIcon />
          </Button>
        </div>
        <DataTable
          // @ts-ignore
          data={filteredAndSortedResults || []}
          columns={columns}
          isLoading={isLoading}
        />
      </Card>

      {/* Approval Workflow Modal/Panel */}
      {selectedPR && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto m-4">
            <div className="p-6 border-b flex items-center justify-between">
              <h2 className="text-xl font-semibold">
                Approval Workflow - {selectedPR.ref_number}
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedPR(null)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </Button>
            </div>
            <div className="p-6 space-y-6">
              <ApprovalWorkflow
                purchaseRequestData={{ data: selectedPR }}
                activityMemoData={activityMemoData}
                currentUser={currentUser}
                purchaseRequestId={selectedPR.id}
                onStatusUpdate={handleStatusUpdate}
                key={refreshKey}
              />
              <ApprovalHistory
                purchaseRequestData={{ data: selectedPR }}
                activityMemoData={activityMemoData}
              />
            </div>
          </div>
        </div>
      )}

      {/* Tabbed View Details Modal */}
      {selectedPRForDetails && (
        <>
          {/* Print Styles */}
          <style>{`
            @media print {
              @page {
                size: A4;
                margin: 15mm;
              }

              /* Print only the selected tab's document: everything else on the page (the list
                 behind the dialog, the dialog chrome) is hidden, and the dialog's fixed position
                 and scroll limits are released so the whole document prints. */
              body * {
                visibility: hidden !important;
              }
              #tab-content,
              #tab-content * {
                visibility: visible !important;
              }
              .pr-details-overlay,
              .pr-details-overlay > div,
              .pr-details-overlay :has(> #tab-content) {
                position: static !important;
                inset: auto !important;
                overflow: visible !important;
                max-height: none !important;
                background: none !important;
                box-shadow: none !important;
                margin: 0 !important;
              }
              #tab-content {
                position: absolute !important;
                left: 0;
                top: 0;
                display: block !important;
                width: 100%;
                max-width: 100%;
                padding: 0 !important;
                margin: 0 !important;
              }
              #tab-content button {
                display: none !important;
              }

              /* Professional document styling */
              table {
                border-collapse: collapse;
                width: 100%;
                page-break-inside: avoid;
              }

              th, td {
                border: 2px solid #000 !important;
                padding: 8px 12px !important;
              }

              th {
                background-color: #e5e7eb !important;
                font-weight: 700 !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }

              .bg-gray-200, .bg-gray-100, .bg-gray-50 {
                background-color: #e5e7eb !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }

              .bg-blue-200 {
                background-color: #bfdbfe !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }

              /* Ensure logos show in print */
              img {
                display: block !important;
                max-width: 100px;
                height: auto;
              }

              /* Borders */
              .border, .border-black {
                border: 2px solid #000 !important;
              }

              .border-b {
                border-bottom: 2px solid #000 !important;
              }

              /* Typography */
              body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif !important;
                font-size: 12px;
                line-height: 1.5;
                color: #000 !important;
                background: white !important;
              }

              .font-bold {
                font-weight: 700 !important;
              }

              .underline {
                text-decoration: underline;
              }
            }
          `}</style>

          <div className="pr-details-overlay fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-7xl max-h-[95vh] overflow-y-auto m-4">
            {/* Modal Header */}
            <div className="p-4 border-b flex items-center justify-between bg-gray-50 print-hide">
              <div className="flex items-center gap-4">
                <h2 className="text-lg font-semibold">Purchase Request Details</h2>
                <span className="text-sm text-gray-600">Ref: {selectedPRForDetails.ref_number}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedPRForDetails(null);
                  setActiveTab(0);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </Button>
            </div>

            {/* Tab Navigation */}
            <div className="flex border-b bg-gray-50 print-hide">
              {['Activity Memo', 'Expense Table', 'Purchase Request'].map((tab, index) => (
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
              {/* Tab Content Container */}
              <div id="tab-content" className="p-8 bg-white min-h-[600px]">

                {/* Activity Memo Tab - AHNi Internal Memo Format */}
                {activeTab === 0 && (
                  <div className="max-w-5xl mx-auto">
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

                    {detailsActivityMemoData ? (
                      /* Real Activity Memo Content */
                      <div className="space-y-4">
                        {/* To / Through / From */}
                        <MemoPeople memo={detailsActivityMemoData} />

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
                            <span>{detailsActivityMemoData.requested_date || selectedPRForDetails.date_of_request}</span>
                          </div>
                          <div className="flex gap-4 mb-6">
                            <span className="font-bold">Subject:</span>
                            <span className="underline">{detailsActivityMemoData.subject || selectedPRForDetails.title}</span>
                          </div>
                        </div>

                        {/* Main Content */}
                        <div className="mt-6 leading-relaxed text-justify">
                          <p>{detailsActivityMemoData.comment || `
                            This memo seeks approval for the procurement implementation of activities under the ${md.activity}.
                            The activities are requesting approval to implement operational activities as approved in budget line ${
                              md.budgetLineCode
                            } for effective operations in the state for the current reporting period.
                          `}</p>

                          <p className="mt-4">
                            This is therefore a request to approve the sum of{" "}
                            <strong>{amountInWords(memoTotal)} (₦{formatCurrency(memoTotal)})</strong>{" "}
                            only to be charged to {md.budgetLineCode} for immediate procurement of listed items/execution of activities for effective operations in the state.
                          </p>

                          <p className="mt-4">
                            Please, attached is the activity budget for your review and approval.
                          </p>

                          <p className="mt-4">Thank you.</p>
                        </div>

                        {/* Budget page (Programs/Finance) */}
                        <div className="mt-8 pt-6 border-t border-gray-300 print:break-before-page">
                          <MemoBudgetCheck memo={detailsActivityMemoData} />
                        </div>
                      </div>
                    ) : (
                      /* Fallback using Purchase Request data when no activity memo */
                      <div className="space-y-6">
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <p className="text-blue-800 text-sm text-center">
                            This Purchase Request was created directly (not through Activity Memo flow). Showing Purchase Request details below.
                          </p>
                        </div>

                        {/* Use Purchase Request data */}
                        <div className="space-y-4">
                          {/* To/Through/From Section */}
                          <div className="space-y-3">
                            <div className="flex items-start gap-4">
                              <span className="font-bold w-16">To:</span>
                              <div className="flex-1">
                                <div className="border-b border-black pb-1">
                                  {personLabel(selectedPRForDetails.approved_by_detail, 'Please select approver in form')}
                                </div>
                              </div>
                              <div className="text-right text-sm w-24">
                                <div>{selectedPRForDetails.approved_date || selectedPRForDetails.date_of_request}</div>
                              </div>
                            </div>
                            <div className="flex items-start gap-4">
                              <span className="font-bold w-16">Through:</span>
                              <div className="flex-1 space-y-1">
                                {/* reviewer, then authoriser, in the order they sign */}
                                <div className="border-b border-black pb-1">
                                  {personLabel(selectedPRForDetails.reviewed_by_detail, 'Please select reviewer in form')}
                                </div>
                                <div className="border-b border-black pb-1">
                                  {personLabel((selectedPRForDetails as any).authorised_by_detail, 'Please select authorizer in form')}
                                </div>
                              </div>
                              <div className="text-right text-sm w-24 space-y-1">
                                <div>{(selectedPRForDetails as any).reviewed_date || ''}</div>
                                <div>{(selectedPRForDetails as any).authorised_date || ''}</div>
                              </div>
                            </div>
                            <div className="flex items-start gap-4">
                              <span className="font-bold w-16">From:</span>
                              <div className="flex-1">
                                <div className="border-b border-black pb-1">
                                  {personLabel(selectedPRForDetails.requested_by_detail || (typeof selectedPRForDetails.requested_by === 'object' ? selectedPRForDetails.requested_by : null), 'Please select requester in form')}
                                </div>
                              </div>
                              <div className="text-right text-sm w-24">
                                <div>{selectedPRForDetails.date_of_request || selectedPRForDetails.request_date}</div>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-8 mt-6">
                            <div className="space-y-2">
                              <div className="flex gap-4">
                                <span className="font-bold">Department:</span>
                                <span>{selectedPRForDetails.requesting_department_detail?.name || 'N/A'}</span>
                              </div>
                              <div className="flex gap-4">
                                <span className="font-bold">Location:</span>
                                <span>{selectedPRForDetails.location_detail?.name || 'N/A'}</span>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <div className="flex gap-4">
                                <span className="font-bold">Total Amount:</span>
                                <span>
                                  ₦{selectedPRForDetails.items?.reduce((sum: number, item: any) => {
                                    const amount = parseFloat(item.sub_total_amount?.toString() || item.amount?.toString() || "0");
                                    return sum + amount;
                                  }, 0).toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-6">
                            <div className="flex gap-4 mb-4">
                              <span className="font-bold">Date:</span>
                              <span>{selectedPRForDetails.date_of_request}</span>
                            </div>
                            <div className="flex gap-4 mb-6">
                              <span className="font-bold">Subject:</span>
                              <span className="underline">{selectedPRForDetails.title || 'Purchase Request'}</span>
                            </div>
                          </div>

                          <div className="mt-6 leading-relaxed text-justify">
                            <p>
                              This is a purchase request for {selectedPRForDetails.requesting_department_detail?.name || 'department'} operations.
                              The request is for procurement of {selectedPRForDetails.items?.length || 0} item(s) to be delivered to {selectedPRForDetails.location_detail?.name || 'specified location'}.
                            </p>

                            <p className="mt-4">
                              This is therefore a request to approve the sum of{" "}
                              <strong>{amountInWords(prTotal)} (₦{formatCurrency(prTotal)})</strong>{" "}
                              only for immediate procurement of listed items.
                            </p>

                            <p className="mt-4">
                              Please find the item details in the Purchase Request tab for your review and approval.
                            </p>

                            <p className="mt-4">Thank you.</p>
                          </div>
                        </div>
                      </div>
                    )}

                  </div>
                )}

                {/* Expense Table Tab - AHNi Activity Expense Sheet Format */}
                {activeTab === 1 && (
                  <div className="max-w-5xl mx-auto">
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
                        Activity: {md.activity !== "N/A" ? md.activity : selectedPRForDetails.title || "N/A"}
                      </div>

                      {/* Request Details Grid */}
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="space-y-2">
                          <div className="flex">
                            <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Request Date:</span>
                            <span className="flex-1 p-1 border border-black">{detailsActivityMemoData?.requested_date || selectedPRForDetails.date_of_request || 'N/A'}</span>
                          </div>
                          <div className="flex">
                            <span className="w-24 font-bold bg-gray-200 p-1 border border-black">Location:</span>
                            <span className="flex-1 p-1 border border-black">{md.location !== "N/A" ? md.location : selectedPRForDetails.location_detail?.name || "N/A"}</span>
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

                    <MemoExpenseTable expenses={(detailsActivityMemoData?.expenses || []) as any[]} />

                    {/* Signature Section */}
                    <div className="mt-6 border border-black"><MemoSignOff memo={detailsActivityMemoData} /></div>

                  </div>
                )}

                {/* Purchase Request Tab - AHNi Purchase Request Form Format */}
                {activeTab === 2 && (
                  <div className="max-w-5xl mx-auto">
                    {/* AHNi Header with Logo and Contact Details */}
                    <div className="text-center mb-6">
                      <div className="flex items-center justify-center gap-4 mb-2">
                        <img
                          src={(logoPng as any).src || logoPng}
                          alt="AHNi Logo"
                          width={60}
                          className="object-contain"
                        />
                        <div>
                          <h1 className="text-xl font-bold">Achieving Health Nigeria Initiative (AHNi)</h1>
                          <p className="text-xs">No. 30 Anthony Enahoro Street, Utako District, Abuja, Nigeria</p>
                          <p className="text-xs">Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511</p>
                        </div>
                      </div>
                      <h2 className="text-lg font-bold underline mt-4">PURCHASE REQUEST FORM</h2>
                    </div>

                    {/* Request Information Grid */}
                    <div className="border border-black p-4 mb-4">
                      <div className="grid grid-cols-4 gap-4 mb-4">
                        <div className="col-span-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold">Date of Request:</span>
                            <span className="border border-black px-2 py-1 flex-1 text-center">
                              {selectedPRForDetails.date_of_request || selectedPRForDetails.request_date || 'N/A'}
                            </span>
                          </div>
                        </div>
                        <div className="col-span-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold">Required Date:</span>
                            <span className="border border-black px-2 py-1 flex-1 text-center">
                              {selectedPRForDetails.date_required || selectedPRForDetails.required_date || 'N/A'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-4">
                        <div className="col-span-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold">Requesting Dept.:</span>
                            <span className="border border-black px-2 py-1 flex-1 text-center">
                              {selectedPRForDetails.requesting_department_detail?.name || 'N/A'}
                            </span>
                          </div>
                        </div>
                        <div className="col-span-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold">Deliver to:</span>
                            <span className="border border-black px-2 py-1 flex-1 text-center">
                              {selectedPRForDetails.location_detail?.name || 'N/A'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Where this PR comes from: its number and, for a memo PR, the memo and what it is charged to */}
                      <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm border border-black p-2">
                        <div><span className="font-bold">PR No.:</span> {selectedPRForDetails.ref_number || 'N/A'}</div>
                        <div><span className="font-bold">Activity Memo:</span> {detailsActivityMemoData?.ref_number || (selectedPRForDetails.request_memo ? 'Linked memo' : 'None (standalone PR)')}</div>
                        {detailsActivityMemoData && (
                          <>
                            <div><span className="font-bold">Activity:</span> {md.activity}</div>
                            <div><span className="font-bold">Project:</span> {md.project || 'N/A'}</div>
                            <div><span className="font-bold">Budget Line:</span> {md.budgetLine}</div>
                            <div><span className="font-bold">Funding Source:</span> {md.fundingSource}</div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Items Table - AHNi Official Format */}
                    <table className="w-full border-collapse border border-black text-sm mb-4">
                      <thead>
                        <tr className="bg-gray-200">
                          <th className="border border-black px-2 py-3 text-center font-bold">S/N</th>
                          <th className="border border-black px-4 py-3 text-center font-bold">Description of items/services</th>
                          <th className="border border-black px-2 py-3 text-center font-bold">FCO</th>
                          <th className="border border-black px-2 py-3 text-center font-bold">NO of Persons/Unit</th>
                          <th className="border border-black px-2 py-3 text-center font-bold">No of Days</th>
                          <th className="border border-black px-2 py-3 text-center font-bold">Unit Cost</th>
                          <th className="border border-black px-2 py-3 text-center font-bold">Amount =N=</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedPRForDetails.items && selectedPRForDetails.items.length > 0 ? (
                          groupPrItems(selectedPRForDetails.items as any[]).map((group, g) => (
                            <React.Fragment key={group.heading}>
                              <tr className="bg-gray-100">
                                <td className="border border-black px-2 py-2 text-center font-bold">{g + 1}</td>
                                <td className="border border-black px-4 py-2 font-bold" colSpan={6}>{group.heading}</td>
                              </tr>
                              {group.items.map((item: any, index: number) => (
                                <tr key={item?.id || index}>
                                  <td className="border border-black px-2 py-2 text-center"></td>
                              <td className="border border-black px-4 py-2">
                                {item.item?.name || item.item_detail?.name || item.description}
                              </td>
                              <td className="border border-black px-2 py-2 text-center">
                                {item.fconumber_details?.[0]?.module_name ||
                                 item.fconumber_details?.[0]?.name ||
                                 item.fconumber_details?.[0]?.module_code ||
                                 item.fconumber_details?.[0]?.code ||
                                 item.fconumber ||
                                 item.fco_number ||
                                 item.fco ||
                                 ''}
                              </td>
                              <td className="border border-black px-2 py-2 text-center">
                                {item.num_of_persons || item.quantity || item.units || '1'}
                              </td>
                              <td className="border border-black px-2 py-2 text-center">
                                {item.duration || item.num_of_months || item.num_of_days || '1'}
                              </td>
                              <td className="border border-black px-2 py-2 text-right">
                                {item.unit_cost ? parseFloat(item.unit_cost.toString()).toLocaleString() : '0'}
                              </td>
                              <td className="border border-black px-2 py-2 text-right">
                                {item.sub_total_amount ? parseFloat(item.sub_total_amount.toString()).toLocaleString() :
                                 item.amount ? parseFloat(item.amount.toString()).toLocaleString() : '0'}
                              </td>
                                </tr>
                              ))}
                            </React.Fragment>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} className="border border-black px-4 py-3 text-center text-gray-600">No items on this purchase request.</td>
                          </tr>
                        )}

                        {/* Total Row */}
                        <tr className="bg-gray-100">
                          <td colSpan={6} className="border border-black px-4 py-3 text-right font-bold text-lg">TOTAL</td>
                          <td className="border border-black px-2 py-3 text-right font-bold text-lg">
                            {selectedPRForDetails.items && selectedPRForDetails.items.length > 0
                              ? selectedPRForDetails.items.reduce((sum: number, item: any) => {
                                  const amount = parseFloat(item.sub_total_amount?.toString() || item.amount?.toString() || "0");
                                  return sum + amount;
                                }, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                              : selectedPRForDetails.total_amount
                                ? parseFloat(selectedPRForDetails.total_amount.toString()).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                                : '0.00'
                            }
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    {/* Special Instructions */}
                    <div className="mb-6">
                      <div className="flex items-start gap-2">
                        <span className="font-bold">Special instructions/specification:</span>
                        <span className="border-b border-black px-2 flex-1 min-h-[24px]">
                          {selectedPRForDetails.special_instruction || selectedPRForDetails.special_instructions || ''}
                        </span>
                      </div>
                    </div>

                    {/* Signature Section */}
                    <div className="border border-black">
                      <table className="w-full text-sm">
                        <tbody>
                          {/* Requested By */}
                          <tr>
                            <td className="border border-black px-4 py-3 font-bold w-1/6">Requested By:</td>
                            <td className="border border-black px-4 py-3 w-1/4">
                              <div>
                                <span className="font-bold">Name:</span>
                                <span className="ml-2">
                                  {(typeof selectedPRForDetails.requested_by === 'object' && selectedPRForDetails.requested_by) ? (
                                    selectedPRForDetails.requested_by.name ||
                                    `${selectedPRForDetails.requested_by.first_name || ''} ${selectedPRForDetails.requested_by.last_name || ''}`.trim() ||
                                    selectedPRForDetails.requested_by.email ||
                                    'Requester'
                                  ) : selectedPRForDetails.requested_by_detail ? (
                                    selectedPRForDetails.requested_by_detail.name ||
                                    `${selectedPRForDetails.requested_by_detail.first_name || ''} ${selectedPRForDetails.requested_by_detail.last_name || ''}`.trim() ||
                                    selectedPRForDetails.requested_by_detail.email ||
                                    'Requester'
                                  ) : (
                                    'N/A'
                                  )}
                                </span>
                              </div>
                            </td>
                            <td className="border border-black px-4 py-3 w-1/4">
                              <span className="font-bold">Signature:</span>
                              <span className="ml-8">_________________________</span>
                            </td>
                            <td className="border border-black px-4 py-3 w-1/4">
                              <span className="font-bold">Date:</span>
                              <span className="ml-2">{selectedPRForDetails.date_of_request || selectedPRForDetails.request_date || ''}</span>
                            </td>
                          </tr>

                          {/* Reviewed By */}
                          <tr>
                            <td className="border border-black px-4 py-3 font-bold">Reviewed By:</td>
                            <td className="border border-black px-4 py-3">
                              <div>
                                <span className="font-bold">Name:</span>
                                <span className="ml-2">
                                  {selectedPRForDetails.reviewed_by_detail ? (
                                    selectedPRForDetails.reviewed_by_detail.name ||
                                    `${selectedPRForDetails.reviewed_by_detail.first_name || ''} ${selectedPRForDetails.reviewed_by_detail.last_name || ''}`.trim() ||
                                    selectedPRForDetails.reviewed_by_detail.email ||
                                    'Reviewer'
                                  ) : (
                                    'N/A'
                                  )}
                                </span>
                              </div>
                            </td>
                            <td className="border border-black px-4 py-3">
                              <span className="font-bold">Signature:</span>
                              <span className="ml-8">_________________________</span>
                            </td>
                            <td className="border border-black px-4 py-3">
                              <span className="font-bold">Date:</span>
                              <span className="ml-2">{selectedPRForDetails.reviewed_date || ''}</span>
                            </td>
                          </tr>

                          {/* Authorised By */}
                          <tr>
                            <td className="border border-black px-4 py-3 font-bold">Authorised By:</td>
                            <td className="border border-black px-4 py-3">
                              <div>
                                <span className="font-bold">Name:</span>
                                <span className="ml-2">
                                  {(selectedPRForDetails.authorised_by_detail || selectedPRForDetails.authorized_by_detail) ? (
                                    (selectedPRForDetails.authorised_by_detail || selectedPRForDetails.authorized_by_detail).name ||
                                    `${(selectedPRForDetails.authorised_by_detail || selectedPRForDetails.authorized_by_detail).first_name || ''} ${(selectedPRForDetails.authorised_by_detail || selectedPRForDetails.authorized_by_detail).last_name || ''}`.trim() ||
                                    (selectedPRForDetails.authorised_by_detail || selectedPRForDetails.authorized_by_detail).email ||
                                    'Authorizer'
                                  ) : (
                                    'N/A'
                                  )}
                                </span>
                              </div>
                            </td>
                            <td className="border border-black px-4 py-3">
                              <span className="font-bold">Signature:</span>
                              <span className="ml-8">_________________________</span>
                            </td>
                            <td className="border border-black px-4 py-3">
                              <span className="font-bold">Date:</span>
                              <span className="ml-2">{selectedPRForDetails.authorized_date || ''}</span>
                            </td>
                          </tr>

                          {/* Approved By */}
                          <tr>
                            <td className="border border-black px-4 py-3 font-bold">Approved By:</td>
                            <td className="border border-black px-4 py-3">
                              <div>
                                <span className="font-bold">Name:</span>
                                <span className="ml-2">
                                  {selectedPRForDetails.approved_by_detail ? (
                                    selectedPRForDetails.approved_by_detail.name ||
                                    `${selectedPRForDetails.approved_by_detail.first_name || ''} ${selectedPRForDetails.approved_by_detail.last_name || ''}`.trim() ||
                                    selectedPRForDetails.approved_by_detail.email ||
                                    'Approver'
                                  ) : (
                                    'N/A'
                                  )}
                                </span>
                              </div>
                            </td>
                            <td className="border border-black px-4 py-3">
                              <span className="font-bold">Signature:</span>
                              <span className="ml-8">_________________________</span>
                            </td>
                            <td className="border border-black px-4 py-3">
                              <span className="font-bold">Date:</span>
                              <span className="ml-2">{selectedPRForDetails.approved_date || ''}</span>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                  </div>
                )}
              </div>

              {/* Navigation and Action Buttons */}
              <div className="flex items-center justify-between p-4 border-t bg-gray-50 print-hide">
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
                    onClick={() => setActiveTab(Math.min(2, activeTab + 1))}
                    disabled={activeTab === 2}
                    variant="outline"
                    size="sm"
                  >
                    Next →
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => window.print()}
                    variant="outline"
                    size="sm"
                  >
                    🖨️ Print
                  </Button>
                  <Button
                    onClick={() => {
                      // Download functionality disabled - use Print to PDF instead
                      toast.info('To download, use the Print button and select "Save as PDF".');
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
        </>
      )}
    </section>
  );
}

export default PurchaseRequest;
