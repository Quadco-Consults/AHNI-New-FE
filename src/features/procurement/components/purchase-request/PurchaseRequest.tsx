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
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";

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
  const prd: any = selectedPRForDetails;
  // name of a person on the PR form, as before: name, first + last, email, else the role word
  const prPerson = (u: any, role: string): string =>
    u ? u.name || `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email || role : 'N/A';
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

              {/* For Approved PR Tab: Show Assign To */}
              {isApproved && (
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
                  {data?.assigned_to ? "Change procurement officer" : "Assign procurement officer"}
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

              body {
                background: white !important;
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
              <div id="tab-content" className="p-8 bg-gray-50 min-h-[600px] print:bg-white">

                {/* Activity Memo Tab - AHNi Internal Memo */}
                {activeTab === 0 && (
                  <DocumentPage>
                    <DocumentHeader
                      title="Internal Memo"
                      reference={detailsActivityMemoData?.ref_number || prd.ref_number}
                      date={detailsActivityMemoData ? (detailsActivityMemoData.requested_date || prd.date_of_request) : prd.date_of_request}
                    />

                    {detailsActivityMemoData ? (
                      /* Real Activity Memo Content */
                      <div>
                        {/* To / Through / From */}
                        <MemoPeople memo={detailsActivityMemoData} />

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
                            ]}
                          />
                        </DocSection>

                        <p className="mt-5"><span className="font-bold">Date:</span> {docDate(detailsActivityMemoData.requested_date || prd.date_of_request)}</p>
                        <p className="mt-1"><span className="font-bold">Subject:</span> <span className="underline">{detailsActivityMemoData.subject || prd.title}</span></p>

                        <div className="mt-4 text-justify leading-relaxed">
                          <p>{detailsActivityMemoData.comment || `
                            This memo seeks approval for the procurement implementation of activities under the ${md.activity}.
                            The activities are requesting approval to implement operational activities as approved in budget line ${
                              md.budgetLineCode
                            } for effective operations in the state for the current reporting period.
                          `}</p>

                          <p className="mt-3">
                            This is therefore a request to approve the sum of{" "}
                            <strong>{amountInWords(memoTotal)} (NGN {docMoney(memoTotal)})</strong>{" "}
                            only to be charged to {md.budgetLineCode} for immediate procurement of listed items/execution of activities for effective operations in the state.
                          </p>
                          <p className="mt-3">Please, attached is the activity budget for your review and approval.</p>
                          <p className="mt-3">Thank you.</p>
                        </div>

                        {/* Budget page (Programs/Finance) */}
                        <div className="mt-8 border-t border-black pt-4 print:break-before-page">
                          <MemoBudgetCheck memo={detailsActivityMemoData} />
                        </div>
                      </div>
                    ) : (
                      /* Fallback using Purchase Request data when no activity memo */
                      <div>
                        <p className="mb-3 text-[12px] italic">
                          This Purchase Request was created directly (not through Activity Memo flow). Showing Purchase Request details below.
                        </p>

                        <table className={docTable}>
                          <tbody>
                            <tr>
                              <th className={`${docTh} w-24`}>To</th>
                              <td className={docTd}>{personLabel(prd.approved_by_detail, 'Please select approver in form')}</td>
                              <td className={`${docTd} w-40`}>{docDate(prd.approved_date || prd.date_of_request)}</td>
                            </tr>
                            <tr>
                              <th className={docTh}>Through</th>
                              <td className={docTd}>{personLabel(prd.reviewed_by_detail, 'Please select reviewer in form')}</td>
                              <td className={docTd}>{docDate(prd.reviewed_date)}</td>
                            </tr>
                            <tr>
                              <th className={docTh}></th>
                              <td className={docTd}>{personLabel(prd.authorised_by_detail, 'Please select authorizer in form')}</td>
                              <td className={docTd}>{docDate(prd.authorised_date)}</td>
                            </tr>
                            <tr>
                              <th className={docTh}>From</th>
                              <td className={docTd}>{personLabel(prd.requested_by_detail || (typeof prd.requested_by === 'object' ? prd.requested_by : null), 'Please select requester in form')}</td>
                              <td className={docTd}>{docDate(prd.date_of_request || prd.request_date)}</td>
                            </tr>
                          </tbody>
                        </table>

                        <DocSection>
                          <DocFields
                            rows={[
                              ["Department", prd.requesting_department_detail?.name || 'N/A'],
                              ["Total amount", `NGN ${docMoney(prTotal)}`],
                              ["Location", prd.location_detail?.name || 'N/A'],
                              ["Date", docDate(prd.date_of_request)],
                            ]}
                          />
                        </DocSection>

                        <p className="mt-4"><span className="font-bold">Subject:</span> <span className="underline">{prd.title || 'Purchase Request'}</span></p>

                        <div className="mt-4 text-justify leading-relaxed">
                          <p>
                            This is a purchase request for {prd.requesting_department_detail?.name || 'department'} operations.
                            The request is for procurement of {prd.items?.length || 0} item(s) to be delivered to {prd.location_detail?.name || 'specified location'}.
                          </p>
                          <p className="mt-3">
                            This is therefore a request to approve the sum of{" "}
                            <strong>{amountInWords(prTotal)} (NGN {docMoney(prTotal)})</strong>{" "}
                            only for immediate procurement of listed items.
                          </p>
                          <p className="mt-3">Please find the item details in the Purchase Request tab for your review and approval.</p>
                          <p className="mt-3">Thank you.</p>
                        </div>
                      </div>
                    )}
                  </DocumentPage>
                )}

                {/* Expense Table Tab - AHNi Activity Expense Sheet */}
                {activeTab === 1 && (
                  <DocumentPage wide>
                    <DocumentHeader
                      title="Activity Expense Sheet"
                      subtitle={`Activity: ${md.activity !== "N/A" ? md.activity : prd.title || "N/A"}`}
                      reference={detailsActivityMemoData?.ref_number}
                    />

                    <DocFields
                      rows={[
                        ["Request date", docDate(detailsActivityMemoData?.requested_date || prd.date_of_request) || 'N/A'],
                        ["Location", md.location !== "N/A" ? md.location : prd.location_detail?.name || "N/A"],
                        ["Duration", md.period],
                      ]}
                    />

                    <DocSection title="Charged to">
                      <DocFields
                        rows={[
                          ["FCO #", md.fco],
                          ["Module", md.module],
                          ["Budget line #", md.budgetLine],
                          ["Cost input #", md.costInput],
                          ["Funding source", md.fundingSource],
                          ["Cost grouping #", md.costGrouping],
                          ["Intervention", md.intervention],
                          ["Cost category", md.costCategory],
                          ...(md.project ? [["Project", md.project] as [React.ReactNode, React.ReactNode]] : []),
                        ]}
                      />
                    </DocSection>

                    <DocSection>
                      <MemoExpenseTable expenses={(detailsActivityMemoData?.expenses || []) as any[]} />
                    </DocSection>

                    {/* Signature Section */}
                    <div className="mt-6 border border-black"><MemoSignOff memo={detailsActivityMemoData} /></div>
                  </DocumentPage>
                )}

                {/* Purchase Request Tab - AHNi Purchase Request Form */}
                {activeTab === 2 && (
                  <DocumentPage>
                    <DocumentHeader
                      title="Purchase Request Form"
                      reference={prd.ref_number || 'N/A'}
                      referenceLabel="PR No"
                      date={prd.date_of_request || prd.request_date}
                    />
                    <p className="-mt-3 mb-3 text-center text-[12px]">Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511</p>

                    <DocFields
                      rows={[
                        ["Date of request", docDate(prd.date_of_request || prd.request_date) || 'N/A'],
                        ["Required date", docDate(prd.date_required || prd.required_date) || 'N/A'],
                        ["Requesting dept.", prd.requesting_department_detail?.name || 'N/A'],
                        ["Deliver to", prd.location_detail?.name || 'N/A'],
                        ["PR No.", prd.ref_number || 'N/A'],
                        ["Activity memo", detailsActivityMemoData?.ref_number || (prd.request_memo ? 'Linked memo' : 'None (standalone PR)')],
                      ]}
                    />

                    {detailsActivityMemoData && (
                      <DocSection title="Charged to">
                        <DocFields
                          rows={[
                            ["Activity", md.activity],
                            ["Project", md.project || 'N/A'],
                            ["Budget line", md.budgetLine],
                            ["Funding source", md.fundingSource],
                          ]}
                        />
                      </DocSection>
                    )}

                    <DocSection title="Items and services">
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
                          {prd.items && prd.items.length > 0 ? (
                            groupPrItems(prd.items as any[]).map((group, g) => (
                              <React.Fragment key={group.heading}>
                                <tr>
                                  <td className={`${docTd} font-bold`}>{g + 1}</td>
                                  <td className={`${docTd} font-bold`} colSpan={6}>{group.heading}</td>
                                </tr>
                                {group.items.map((item: any, index: number) => (
                                  <tr key={item?.id || index}>
                                    <td className={docTd}></td>
                                    <td className={docTd}>{item.item?.name || item.item_detail?.name || item.description}</td>
                                    <td className={docTd}>
                                      {item.fconumber_details?.[0]?.module_name ||
                                       item.fconumber_details?.[0]?.name ||
                                       item.fconumber_details?.[0]?.module_code ||
                                       item.fconumber_details?.[0]?.code ||
                                       item.fconumber ||
                                       item.fco_number ||
                                       item.fco ||
                                       ''}
                                    </td>
                                    <td className={docTdRight}>{item.num_of_persons || item.quantity || item.units || '1'}</td>
                                    <td className={docTdRight}>{item.duration || item.num_of_months || item.num_of_days || '1'}</td>
                                    <td className={docTdRight}>{docMoney(item.unit_cost || 0)}</td>
                                    <td className={docTdRight}>{docMoney(item.sub_total_amount || item.amount || 0)}</td>
                                  </tr>
                                ))}
                              </React.Fragment>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={7} className={`${docTd} text-center`}>No items on this purchase request.</td>
                            </tr>
                          )}
                          <tr className="font-bold">
                            <td colSpan={6} className={`${docTd} text-right`}>Total</td>
                            <td className={docTdRight}>
                              {docMoney(
                                prd.items && prd.items.length > 0
                                  ? prd.items.reduce((sum: number, item: any) => sum + parseFloat(item.sub_total_amount?.toString() || item.amount?.toString() || "0"), 0)
                                  : prd.total_amount || 0
                              )}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      <DocTextBlock label="Special instructions/specification" minHeight={32}>
                        {prd.special_instruction || prd.special_instructions || ''}
                      </DocTextBlock>
                    </DocSection>

                    <SignatureBlock
                      title="Approval"
                      signatories={[
                        {
                          label: "Requested by",
                          name: prPerson(typeof prd.requested_by === 'object' && prd.requested_by ? prd.requested_by : prd.requested_by_detail, 'Requester'),
                          date: prd.date_of_request || prd.request_date,
                          done: !!(prd.date_of_request || prd.request_date),
                          doneText: "Submitted in AHNi ERP",
                        },
                        { label: "Reviewed by", name: prPerson(prd.reviewed_by_detail, 'Reviewer'), date: prd.reviewed_date, done: !!prd.reviewed_date },
                        {
                          label: "Authorised by",
                          name: prPerson(prd.authorised_by_detail || prd.authorized_by_detail, 'Authorizer'),
                          date: prd.authorized_date,
                          done: !!prd.authorized_date,
                        },
                        { label: "Approved by", name: prPerson(prd.approved_by_detail, 'Approver'), date: prd.approved_date, done: !!prd.approved_date },
                      ]}
                    />
                    <DocumentFooter />
                  </DocumentPage>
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
