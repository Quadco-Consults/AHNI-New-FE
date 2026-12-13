import Link from "next/link";
import { MemoLetter, MemoBudgetPage, MemoExpenseSheet } from "@/features/procurement/components/activity-memo/AhniMemoDocument";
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
import AhniPurchaseRequestForm from "@/features/procurement/components/purchase-request/AhniPurchaseRequestForm";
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
      // Who sees which requests is decided by the server (requester, approvers, department,
      // procurement staff for approved requests); here only the tab's status filter applies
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

              {/* For Approved PR Tab: Show Assign To (a state buys its own requests up to N1,814,000:
                  its State Team Lead assigns those) */}
              {isApproved && (data as any)?.can_assign_officer !== false && (
                <Button
                  className='flex w-full items-center justify-start gap-2'
                  variant='ghost'
                  onClick={() => {
                    dispatch(
                      openDialog({
                        type: DialogType.AssignPurchaseRequestModal,
                        dialogProps: { id: data?.id, assignedTo: (data?.assigned_to as any)?.id ?? data?.assigned_to },
                      })
                    );
                  }}
                >
                  {data?.assigned_to ? "Change buying officer" : "Assign buying officer"}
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

              {/* Delete: only a pending request nobody has reviewed yet (the server allows only its
                  requester then); approved requests offered Delete to everyone */}
              {String(data?.status || '').toLowerCase() === 'pending' && !data?.reviewed_by && (
                <Button
                  className='flex w-full items-center justify-start gap-2'
                  variant='ghost'
                  onClick={deletePurchaseRequestHandler}
                >
                  <DeleteIcon />
                  Delete
                </Button>
              )}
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

                {/* Activity Memo Tab - AHNi internal memo */}
                {activeTab === 0 && (
                  <div className="space-y-6">
                    <MemoLetter memo={detailsActivityMemoData} />
                    <MemoBudgetPage memo={detailsActivityMemoData} />
                  </div>
                )}

                {/* Expense Table Tab - AHNi expense sheet */}
                {activeTab === 1 && <MemoExpenseSheet memo={detailsActivityMemoData} />}

                {/* Purchase Request Tab - AHNi Purchase Request Form */}
                {activeTab === 2 && (
                  <AhniPurchaseRequestForm pr={selectedPRForDetails} memo={detailsActivityMemoData} showClass={false} />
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
                    Print
                  </Button>
                  <Button
                    onClick={() => {
                      // Download functionality disabled - use Print to PDF instead
                      toast.info('To download, use the Print button and select "Save as PDF".');
                    }}
                    variant="outline"
                    size="sm"
                  >
                    Download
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
