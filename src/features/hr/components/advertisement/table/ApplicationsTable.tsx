"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AdvertisementResults } from "@/features/hr/types/advertisement";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import Link from "next/link";
import { useParams } from "next/navigation";
import { HrRoutes } from "@/constants/RouterConstants";
import EyeIcon from "@/components/icons/EyeIcon";
import ScanIcon from "@/components/icons/ScanIcon";
import DeleteIcon from "@/components/icons/DeleteIcon";
import DataTable from "@/components/Table/DataTable";
// import SearchIcon from "@/components/icons/SearchIcon";
import FilterIcon from "@/components/icons/FilterIcon";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import {
  useGetJobApplications,
  usePatchJobApplicationAccepted,
  usePatchJobApplicationPreferred,
  useUpdateJobApplicationToInterviewed,
  useBulkShortlistApplicants,
  useBulkLonglistApplicants,
  useBulkRejectApplicants,
  useBulkUpdateStatus,
  useSendPreboarding,
} from "@/features/hr/controllers/hrJobApplicationsController";
import { useCombinedApplicationStatus, getStatusDisplay } from "@/features/hr/controllers/useCombinedApplicationStatus";
import { useGetJobAdvertisements, useGetJobAdvertisement } from "@/features/hr/controllers/jobAdvertisementController";
import { Loading } from "@/components/Loading";
import { CheckCheckIcon, ClipboardList, UserCheck, UserX, Users } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { usePaged } from "@/hooks/usePaged";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import useDebounce from "@/utils/useDebounce";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import SearchBar from "@/components/SearchBar";
import { openDialog } from "@/store/ui";
import { DialogType, mediumDailogScreen } from "@/constants/dialogs";
import { useAppDispatch } from "@/hooks/useStore";
import { useGetInterviews } from "@/features/hr/controllers/hrInterviewController";

const ApplicationsTable = ({
  linkTitle,
  id: propId,
  status = "",
  isOnboardingPage = false,
  isHiringManagerView = false,
}: {
  href?: string;
  linkTitle?: string;
  id?: string;
  status?: "LONGLISTED" | "SHORTLISTED" | "PREFERRED" | "ACCEPTED" | "";
  isOnboardingPage?: boolean;
  isHiringManagerView?: boolean;
}) => {
  const dispatch = useAppDispatch();

  // Get ID from URL params if available
  const params = useParams();
  const urlId = params?.id;

  // State for selected advertisement
  const [selectedAdvertId, setSelectedAdvertId] = useState<string | undefined>(
    propId || (urlId as string | undefined)
  );

  // State for advertisement search
  const [advertSearchTerm, setAdvertSearchTerm] = useState("");
  const debouncedAdvertSearch = useDebounce(advertSearchTerm, 1000);

  // State for row selection
  const [rowSelection, setRowSelection] = useState({});
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  // Bulk operation hooks
  const { mutate: bulkShortlist, isPending: isShortlisting } = useBulkShortlistApplicants();
  const { mutate: bulkLonglist, isPending: isLonglisting } = useBulkLonglistApplicants();
  const { mutate: bulkReject, isPending: isRejecting } = useBulkRejectApplicants();
  const { mutate: bulkUpdateStatus, isPending: isUpdating } = useBulkUpdateStatus();

  // Fetch advertisements for dropdown
  const { data: advertsData, isLoading: isLoadingAdverts } =
    useGetJobAdvertisements({
      search: debouncedAdvertSearch,
      size: 1000, // Fetch all advertisements for dropdown
    });

  // Use combined applications + interviews data for real status
  const { data: combinedData, isLoading } = useCombinedApplicationStatus(
    selectedAdvertId || "",
    status
  );

  // Client-side paging. Row selection keys are indexes within the visible
  // page, so selection is cleared whenever the page changes.
  const { pageRows, pagination: basePagination } = usePaged<any>(combinedData || []);
  const pagination = {
    ...basePagination,
    onChange: (p: number) => {
      setRowSelection({});
      basePagination.onChange(p);
    },
  };

  // Determine if we need to show the advertisement selector
  const showAdvertSelector = !propId && !urlId;

  // Get selected application IDs
  const getSelectedIds = () => {
    return Object.keys(rowSelection)
      .filter((key) => rowSelection[key as keyof typeof rowSelection])
      .map((index) => pageRows[Number(index)]?.id)
      .filter(Boolean);
  };

  const selectedCount = getSelectedIds().length;

  // Bulk action handlers
  // HR step on the Submitted tab: APPLIED -> LONGLISTED
  const handleBulkLonglist = () => {
    const ids = getSelectedIds();
    if (ids.length === 0) {
      toast.error("Please select at least one applicant");
      return;
    }
    bulkLonglist({ application_ids: ids }, { onSuccess: () => setRowSelection({}) });
  };

  const handleBulkShortlist = () => {
    const ids = getSelectedIds();
    if (ids.length === 0) {
      toast.error("Please select at least one applicant");
      return;
    }

    bulkShortlist(
      { application_ids: ids },
      {
        onSuccess: () => {
          setRowSelection({});
        },
      }
    );
  };

  const handleBulkReject = () => {
    const ids = getSelectedIds();
    if (ids.length === 0) {
      toast.error("Please select at least one applicant");
      return;
    }

    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }

    bulkReject(
      { application_ids: ids, rejection_reason: rejectionReason },
      {
        onSuccess: () => {
          setRowSelection({});
          setShowRejectDialog(false);
          setRejectionReason("");
        },
      }
    );
  };

  // Internal adverts may skip the test and/or interview (advert's assessment_plan).
  const { data: advertData } = useGetJobAdvertisement(selectedAdvertId || "", !!selectedAdvertId);
  // @ts-ignore
  const plan = advertData?.data?.assessment_plan as { test: boolean; interview: boolean } | undefined;
  const usesInterview = plan?.interview ?? true;
  const selectFromShortlist = !!plan && !plan.test && !plan.interview;

  const handleBulkSelect = () => {
    const ids = getSelectedIds();
    if (ids.length === 0) {
      toast.error("Please select at least one applicant");
      return;
    }
    bulkUpdateStatus(
      { application_ids: ids, status: "ACCEPTED", notes: "Selected without aptitude test or interview (internal advert)" },
      { onSuccess: () => setRowSelection({}) }
    );
  };

  const handleBulkInterview = () => {
    const ids = getSelectedIds();
    if (ids.length === 0) {
      toast.error("Please select at least one applicant");
      return;
    }

    bulkUpdateStatus(
      { application_ids: ids, status: "SHORTLISTED", notes: "Moved to interview pool" },
      {
        onSuccess: () => {
          setRowSelection({});
        },
      }
    );
  };

  // Define columns inside component to access isOnboardingPage
  const getColumns = (): ColumnDef<AdvertisementResults>[] => [
    {
      id: "select",
      size: 50,
      header: ({ table }) => {
        return (
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            onCheckedChange={(value) => {
              table.toggleAllPageRowsSelected(!!value);
            }}
          />
        );
      },
      cell: ({ row }) => {
        return (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => {
              row.toggleSelected(!!value);
            }}
          />
        );
      },
    },
    {
      header: "Applicant Name",
      accessorKey: "applicant_name",
      size: 250,
      cell: ({ row }) => (
        <p>
          {row?.original?.applicant_first_name}{" "}
          {row?.original?.applicant_middle_name}{" "}
          {row?.original?.applicant_last_name}
        </p>
      ),
    },
    {
      header: "Position Applied",
      accessorKey: "position_applied",
      size: 200,
      cell: ({ row }) => (
        <p>{typeof row?.original?.position_applied === 'string' ? row.original.position_applied : 'N/A'}</p>
      ),
    },
    {
      header: "Employment Type",
      accessorKey: "employment_type",
      size: 150,
      cell: ({ row }) => (
        <p>{typeof row?.original?.employment_type === 'string' ? row.original.employment_type : 'N/A'}</p>
      ),
    },
    {
      header: "Candidate Email",
      accessorKey: "applicant_email",
      cell: ({ row }) => (
        <p>{typeof row?.original?.applicant_email === 'string' ? row.original.applicant_email : 'N/A'}</p>
      ),
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: ({ row }) => {
        const statusDisplay = getStatusDisplay(row.original as any);
        return (
          <Badge
            className={`p-1 rounded-lg ${statusDisplay.color}`}
          >
            {statusDisplay.text}
          </Badge>
        );
      },
    },
    {
      header: "Actions",
      id: "actions",
      size: 100,
      cell: ({ row }) => (
        <ActionList
          data={row.original}
          isOnboardingPage={isOnboardingPage}
          currentTabStatus={status}
        />
      ),
    },
  ];

  if (isLoading && selectedAdvertId) {
    return <Loading />;
  }

  return (
    <div className='space-y-6'>
      {showAdvertSelector && (
        <Select onValueChange={setSelectedAdvertId} value={selectedAdvertId}>
          <SelectTrigger className='w-full'>
            <SelectValue placeholder='Select an advertisement' />
          </SelectTrigger>
          <SelectContent>
            {isLoadingAdverts ? (
              <div className='flex justify-center items-center p-4'>
                <p className='text-sm text-muted-foreground'>Loading...</p>
              </div>
            ) : (advertsData?.data?.results || []).length > 0 ? (
              (advertsData?.data?.results || []).map((advert: any) => (
                <SelectItem key={advert.id} value={advert.id}>
                  {advert.title || advert.position?.name || advert.id}
                </SelectItem>
              ))
            ) : (
              <div className='flex justify-center items-center p-4'>
                <p className='text-sm text-muted-foreground'>
                  No advertisements found
                </p>
              </div>
            )}
          </SelectContent>
        </Select>
      )}

      <div className='my-3 border' />

      <div className='flex items-center justify-start gap-2'>
        <SearchBar />

        <Button className='shadow-sm' variant='ghost'>
          <FilterIcon />
        </Button>

        {linkTitle && selectedAdvertId && (
          <div className='ml-auto'>
            <Link
              href={`/dashboard/hr/advertisement/${selectedAdvertId}/application-form`}
            >
              <Button className='flex gap-2 py-6' type='button'>
                <AddSquareIcon />
                <p>{linkTitle}</p>
              </Button>
            </Link>
          </div>
        )}

        {status === "SHORTLISTED" && usesInterview && (
          <div className='ml-auto'>
            <Button
              className='flex gap-2 py-6'
              type='button'
              onClick={() =>
                dispatch(
                  openDialog({
                    type: DialogType.CREATE_INTERVIEW,
                    dialogProps: {
                      ...mediumDailogScreen,
                      header: "Create Interview",
                      data: urlId,
                    },
                  })
                )
              }
            >
              <AddSquareIcon />
              <p>Create Interview</p>
            </Button>
          </div>
        )}
      </div>

      {/* Bulk Action Buttons */}
      {selectedCount > 0 && (
        <div className='flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg'>
          <div className='flex items-center gap-2'>
            <Users className='h-5 w-5 text-blue-600' />
            <span className='font-medium text-blue-900'>
              {selectedCount} {selectedCount === 1 ? 'applicant' : 'applicants'} selected
            </span>
          </div>

          <div className='ml-auto flex items-center gap-2'>
            {/* Submitted tab: HR long-lists. Long List tab: Hiring Manager shortlists.
                ("Shortlist Selected" used to sit on the Submitted tab and called a
                route that didn't exist; shortlisting also requires a long-list first.) */}
            {status === "" && (
              <Button
                variant='default'
                size='sm'
                className='bg-green-600 hover:bg-green-700'
                onClick={handleBulkLonglist}
                disabled={isLonglisting}
              >
                <UserCheck className='h-4 w-4 mr-2' />
                Long-list Selected
              </Button>
            )}
            {status === "LONGLISTED" && (
              <Button
                variant='default'
                size='sm'
                className='bg-green-600 hover:bg-green-700'
                onClick={handleBulkShortlist}
                disabled={isShortlisting}
              >
                <UserCheck className='h-4 w-4 mr-2' />
                Shortlist Selected
              </Button>
            )}

            {status === "SHORTLISTED" && usesInterview && (
              <Button
                variant='default'
                size='sm'
                className='bg-blue-600 hover:bg-blue-700'
                onClick={handleBulkInterview}
                disabled={isUpdating}
              >
                <ClipboardList className='h-4 w-4 mr-2' />
                Move to Interview
              </Button>
            )}
            {status === "SHORTLISTED" && selectFromShortlist && (
              <Button
                variant='default'
                size='sm'
                className='bg-green-600 hover:bg-green-700'
                onClick={handleBulkSelect}
                disabled={isUpdating}
              >
                <CheckCheckIcon className='h-4 w-4 mr-2' />
                Select
              </Button>
            )}

            <Button
              variant='destructive'
              size='sm'
              onClick={() => setShowRejectDialog(true)}
              disabled={isRejecting}
            >
              <UserX className='h-4 w-4 mr-2' />
              Reject Selected
            </Button>

            <Button
              variant='ghost'
              size='sm'
              onClick={() => setRowSelection({})}
            >
              Clear Selection
            </Button>
          </div>
        </div>
      )}

      {!selectedAdvertId ? (
        <div className='text-center py-8 border rounded-md'>
          <p className='text-gray-500'>
            Please select an advertisement to view applications
          </p>
        </div>
      ) : (
        <>
          <DataTable
            data={pageRows}
            columns={getColumns()}
            isLoading={false}
            pagination={pagination}
            state={{ rowSelection }}
            onRowSelectionChange={setRowSelection}
            enableRowSelection
          />

          {/* Reject Dialog */}
          <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Reject Selected Applicants</DialogTitle>
                <DialogDescription>
                  You are about to reject {selectedCount} {selectedCount === 1 ? 'applicant' : 'applicants'}.
                  Please provide a reason for rejection.
                </DialogDescription>
              </DialogHeader>

              <div className='space-y-4 py-4'>
                <div className='space-y-2'>
                  <label className='text-sm font-medium'>Rejection Reason</label>
                  <Textarea
                    placeholder='Enter reason for rejection...'
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    rows={4}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant='ghost'
                  onClick={() => {
                    setShowRejectDialog(false);
                    setRejectionReason("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant='destructive'
                  onClick={handleBulkReject}
                  disabled={isRejecting || !rejectionReason.trim()}
                >
                  {isRejecting ? "Rejecting..." : "Confirm Rejection"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
};

export default ApplicationsTable;

const ActionList = ({
  data,
  isOnboardingPage,
  currentTabStatus,
}: {
  data: any;
  isOnboardingPage: boolean;
  currentTabStatus?: string;
}) => {
  const { patchJobApplicationAccepted } = usePatchJobApplicationAccepted(data?.id as string);
  const { patchJobApplicationPreferred } = usePatchJobApplicationPreferred(data?.id as string);
  const { updateJobApplicationToInterviewed } = useUpdateJobApplicationToInterviewed(data?.id as string);
  const { sendPreboarding } = useSendPreboarding(data?.id as string);

  const statusInfo = getStatusDisplay(data);
  const hasCompletedInterview = data?.interviewCompleted || false;
  const realStatus = statusInfo.status;

  // Determine what actions to show based on current tab
  const isSubmittedTab = !currentTabStatus || currentTabStatus === "";
  const isShortlistTab = currentTabStatus === "SHORTLISTED";
  const isAcceptedTab = currentTabStatus === "ACCEPTED";
  const isPreferredTab = currentTabStatus === "PREFERRED";

  const handleAccepted = async () => {
    try {
      console.log("🎯 Attempting to accept application");
      console.log("📋 Current data.status:", data?.status);
      console.log("📋 Current realStatus:", realStatus);
      console.log("📋 Has completed interview:", hasCompletedInterview);

      if (realStatus === "INTERVIEWED" && data?.status?.toLowerCase() !== "interviewed") {
        console.log("🔄 Auto-syncing database status to INTERVIEWED");
        try {
          const updateResult = await updateJobApplicationToInterviewed();
          console.log("✅ Status auto-sync successful:", updateResult);
          await new Promise(resolve => setTimeout(resolve, 3000));
        } catch (error) {
          console.error("❌ Failed to sync status to INTERVIEWED:", error);
          toast.error("Failed to update interview status. Please try again.");
          return;
        }
      }

      await patchJobApplicationAccepted({ status: "ACCEPTED" });
      toast.success("Applicant accepted successfully");
    } catch (error) {
      console.error("❌ Accept application error:", error);
      const errorMessage = (error as any)?.response?.data?.message || (error as any)?.message || "Failed to update status";
      toast.error(`Failed to accept application: ${errorMessage}`);
    }
  };

  const handlePreferred = async () => {
    try {
      await patchJobApplicationPreferred({ status: "PREFERRED" });
      toast.success("Applicant preferred successfully");
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleSendPreboarding = async () => {
    try {
      await sendPreboarding();
      // Toast is already handled in the hook
    } catch (error) {
      // Error toast is already handled in the hook
      console.error("Send pre-boarding failed:", error);
    }
  };

  return (
    <div className='flex items-center gap-2'>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant='ghost' className='flex gap-2 py-6'>
            <MoreOptionsHorizontalIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent className='w-fit'>
          <div className='flex flex-col items-start justify-between gap-1'>
            <Link
              href={`/dashboard/hr/advertisement/${data?.advertisement}/submitted-applications/${data?.id}`}
              className='flex flex-col items-start justify-between gap-1'
            >
              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
              >
                <EyeIcon />
                View
              </Button>
            </Link>

            {/* Conduct Interview - Only show on Shortlist tab, not on Accepted/onboarding page */}
            {!isSubmittedTab && !isAcceptedTab && !isOnboardingPage && data?.interview?.id && (
              <Link
                href={`/dashboard/hr/interviews/${data.interview.id}/score`}
                className='flex flex-col items-start justify-between gap-1'
              >
                <Button
                  className='w-full flex items-center justify-start gap-2'
                  variant='ghost'
                >
                  <ClipboardList />
                  Conduct Interview
                </Button>
              </Link>
            )}

            {/* Mark as Preferred - Only on Accepted tab */}
            {isAcceptedTab && data?.status?.toLowerCase() === "accepted" && !isOnboardingPage && (
              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
                onClick={handlePreferred}
              >
                <CheckCheckIcon />
                Mark as Preferred
              </Button>
            )}

            {/* Send Pre-boarding - Show for ACCEPTED or PREFERRED status */}
            {(isAcceptedTab || isPreferredTab) &&
             (data?.status?.toLowerCase() === "accepted" || data?.status?.toLowerCase() === "preferred") &&
             data?.status?.toLowerCase() !== "pre_boarding" &&
             !isOnboardingPage && (
              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
                onClick={handleSendPreboarding}
              >
                <Users />
                Send Pre-boarding
              </Button>
            )}

            {/* Onboard - Only on Accepted tab with onboarding page */}
            {isAcceptedTab && data?.status?.toLowerCase() === "accepted" && isOnboardingPage && (
              <Link
                href={`/dashboard/hr/onboarding/start-onboarding/${data?.id}`}
                className='flex flex-col items-start justify-between gap-1'
              >
                <Button
                  className='w-full flex items-center justify-start gap-2'
                  variant='ghost'
                >
                  <CheckCheckIcon />
                  Onboard
                </Button>
              </Link>
            )}

            {/* Onboard - Only on Preferred tab */}
            {isPreferredTab && data?.status?.toLowerCase() === "preferred" && (
              <Link
                href={`/dashboard/hr/onboarding/start/${data?.id}`}
                className='flex flex-col items-start justify-between gap-1'
              >
                <Button
                  className='w-full flex items-center justify-start gap-2'
                  variant='ghost'
                >
                  <ScanIcon />
                  Onboard
                </Button>
              </Link>
            )}

            {/* Accept - Only show after interview is completed, NOT on Submitted or Shortlist tabs */}
            {!isSubmittedTab &&
              !isShortlistTab &&
              realStatus === "INTERVIEWED" &&
              data?.status?.toLowerCase() !== "accepted" && (
                <Button
                  className='w-full flex items-center justify-start gap-2'
                  variant='ghost'
                  onClick={handleAccepted}
                >
                  <CheckCheckIcon />
                  Accept
                </Button>
              )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};
