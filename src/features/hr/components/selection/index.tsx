"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ColumnDef } from "@tanstack/react-table";
import { ArrowRight, CheckCheckIcon, XIcon } from "lucide-react";
import Card from "@/components/Card";
import DataTable from "@/components/Table/DataTable";
import SearchIcon from "@/components/icons/SearchIcon";
import EyeIcon from "@/components/icons/EyeIcon";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useGetJobAdvertisements } from "@/features/hr/controllers/jobAdvertisementController";
import {
  SelectionCandidate,
  useNotSelectCandidate,
  useSelectCandidate,
  useSelectionCandidates,
} from "@/features/hr/controllers/selectionController";
import CandidateAssessmentDialog from "./CandidateAssessmentDialog";
import { TYPE_LABEL } from "./AssessmentSections";

const PAGE_SIZE = 10;
const ALL = "all";

/** Score badge in the AHNi status style; when there is no score, says why. */
const Score = ({ value, used, missing }: { value: number | null; used: boolean; missing: string }) =>
  !used ? (
    <span className='text-xs text-gray-400'>Not used</span>
  ) : value == null ? (
    <span className='text-xs text-gray-400'>{missing}</span>
  ) : (
    <Badge
      className={cn(
        "p-1 rounded-lg",
        value >= 70 ? "bg-green-50 text-green-500" : value >= 50 ? "bg-yellow-50 text-yellow-600" : "bg-red-50 text-red-500"
      )}
    >
      {value}%
    </Badge>
  );

// Only worth showing when the advert skips a step.
const skippedSteps = (c: SelectionCandidate) =>
  !c.uses_test && !c.uses_interview ? "No test or interview" : !c.uses_interview ? "No interview" : !c.uses_test ? "No test" : "";

const Selection = () => {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [advert, setAdvert] = useState(ALL);
  const [toSelect, setToSelect] = useState<SelectionCandidate | null>(null);
  const [toReject, setToReject] = useState<SelectionCandidate | null>(null);
  const [reason, setReason] = useState("");
  const [viewId, setViewId] = useState<string | null>(null);

  // Search after the user stops typing.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading, isError, refetch } = useSelectionCandidates({
    page,
    size: PAGE_SIZE,
    search,
    advertisement: advert === ALL ? "" : advert,
  });
  const { data: advertsData } = useGetJobAdvertisements({ size: 100 });
  const adverts: { id: string; label: string }[] = ((advertsData as any)?.data?.results || []).map((a: any) => ({
    id: a.id,
    label: a.position?.name || a.title,
  }));

  const select = useSelectCandidate();
  const notSelect = useNotSelectCandidate();

  const openReject = (c: SelectionCandidate) => {
    setReason("");
    setToReject(c);
  };

  const columns: ColumnDef<SelectionCandidate>[] = [
    {
      header: "Candidate",
      id: "candidate",
      size: 260,
      cell: ({ row }) => (
        <div>
          <p className='font-medium text-black dark:text-white line-clamp-2' title={row.original.name}>
            {row.original.name}
          </p>
          <p className='truncate text-xs' title={row.original.email}>
            {row.original.email}
          </p>
        </div>
      ),
    },
    {
      header: "Job Title",
      id: "job_title",
      size: 200,
      cell: ({ row }) => {
        const c = row.original;
        return (
          <div>
            <p className='font-medium text-black dark:text-white'>{c.advertisement_title || "N/A"}</p>
            <p className='text-xs'>
              {[TYPE_LABEL[c.job_type] || c.job_type, skippedSteps(c)].filter(Boolean).join(" · ")}
            </p>
          </div>
        );
      },
    },
    {
      header: "Test Score",
      id: "test_score",
      size: 110,
      cell: ({ row }) => <Score value={row.original.test_score} used={row.original.uses_test} missing='Not taken' />,
    },
    {
      header: "Interview Score",
      id: "interview_score",
      size: 130,
      cell: ({ row }) => (
        <div>
          <Score value={row.original.interview_score} used={row.original.uses_interview} missing='Not scored' />
          {row.original.interview_status_behind && (
            <p
              className='mt-1 text-xs text-yellow-600'
              title={`The interview was scored, but the status still says "${row.original.status_label}". Selecting records it as Interviewed first.`}
            >
              Status not updated
            </p>
          )}
        </div>
      ),
    },
    {
      header: "Final Score",
      id: "final_score",
      size: 110,
      cell: ({ row }) => (
        <Score
          value={row.original.final_score}
          used={row.original.uses_test || row.original.uses_interview}
          missing='Not calculated'
        />
      ),
    },
    {
      header: "HR Recommendation",
      id: "recommendation",
      size: 200,
      cell: ({ row }) => {
        const r = row.original.final_recommendation || row.original.interview_recommendation;
        return r ? (
          <p className='line-clamp-2' title={r}>
            {r}
          </p>
        ) : (
          <span className='text-xs text-gray-400'>None yet</span>
        );
      },
    },
    {
      header: "Actions",
      id: "actions",
      size: 80,
      cell: ({ row }) => (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant='ghost' className='flex gap-2 py-6' aria-label='Candidate actions'>
              <MoreOptionsHorizontalIcon />
            </Button>
          </PopoverTrigger>
          <PopoverContent className='w-fit'>
            <div className='flex flex-col items-start justify-between gap-1'>
              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
                onClick={() => setViewId(row.original.id)}
              >
                <EyeIcon />
                View
              </Button>
              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
                onClick={() => setToSelect(row.original)}
              >
                <CheckCheckIcon size={18} />
                Select
              </Button>
              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
                onClick={() => openReject(row.original)}
              >
                <XIcon size={18} />
                Not Selected
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      ),
    },
  ];

  return (
    <div className='space-y-6'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div>
          <h1 className='text-2xl font-bold'>Selection</h1>
          <p className='text-gray-600 mt-2'>
            Candidates across all adverts who have finished their assessment and are waiting for a decision.
          </p>
        </div>
        {!!data?.selected_count && (
          <Button asChild variant='outline'>
            <Link href='/dashboard/hr/onboarding?stage=selected'>
              {data.selected_count} already selected · Pre-boarding &amp; Onboarding
              <ArrowRight className='ml-1 h-4 w-4' />
            </Link>
          </Button>
        )}
      </div>

      <Card className='space-y-4'>
        <div className='flex flex-wrap items-center justify-start gap-2'>
          <span className='flex items-center w-full sm:w-1/3 px-2 py-2 border rounded-lg'>
            <SearchIcon />
            <input
              className='ml-2 h-6 border-none bg-none focus:outline-none outline-none w-[100%]'
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              type='text'
              placeholder='Search by name, email or job...'
              aria-label='Search candidates'
            />
          </span>
          <Select
            value={advert}
            onValueChange={(v) => {
              setAdvert(v);
              setPage(1);
            }}
          >
            <SelectTrigger className='w-[240px]' aria-label='Filter by advert'>
              <SelectValue placeholder='All adverts' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All adverts</SelectItem>
              {adverts.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className='text-sm text-gray-600'>Waiting for a decision: {data?.count ?? 0}</p>
        </div>

        {isError ? (
          <div className='text-center py-8 border rounded-md space-y-2'>
            <p className='text-red-500'>The candidates couldn&apos;t be loaded.</p>
            <Button variant='outline' onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <DataTable
            data={data?.results || []}
            columns={columns}
            isLoading={isLoading}
            pagination={{
              total: data?.count || 0,
              pageSize: PAGE_SIZE,
              page,
              onChange: (p: number) => setPage(p),
            }}
          />
        )}
      </Card>

      <CandidateAssessmentDialog
        id={viewId}
        onClose={() => setViewId(null)}
        onSelect={(c) => {
          setViewId(null);
          setToSelect(c);
        }}
        onNotSelect={(c) => {
          setViewId(null);
          openReject(c);
        }}
      />

      <ConfirmationDialog
        open={!!toSelect}
        title={`Select ${toSelect?.name ?? "this candidate"}?`}
        description={
          `They'll be marked Selected for ${toSelect?.advertisement_title ?? "this advert"} and move to Pre-boarding & Onboarding, where you send them the pre-boarding form.` +
          (toSelect?.interview_status_behind
            ? " Their interview was scored but their status was never updated, so it will be recorded as Interviewed first."
            : "")
        }
        loading={select.isPending}
        onCancel={() => setToSelect(null)}
        onOk={() => {
          if (toSelect) select.mutate(toSelect, { onSettled: () => setToSelect(null) });
        }}
      />

      <Dialog open={!!toReject} onOpenChange={(o) => !o && setToReject(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark {toReject?.name} as not selected?</DialogTitle>
            <DialogDescription>
              Their application for {toReject?.advertisement_title} will be closed as rejected. The reason is kept
              in the application notes.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder='Reason (required), e.g. another candidate scored higher'
            aria-label='Reason for not selecting'
            rows={3}
          />
          <DialogFooter>
            <Button variant='outline' onClick={() => setToReject(null)}>
              Cancel
            </Button>
            <Button
              variant='destructive'
              disabled={!reason.trim() || notSelect.isPending}
              onClick={() => {
                if (!toReject) return;
                notSelect.mutate({ candidate: toReject, reason: reason.trim() }, { onSuccess: () => setToReject(null) });
              }}
            >
              Mark as not selected
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Selection;
