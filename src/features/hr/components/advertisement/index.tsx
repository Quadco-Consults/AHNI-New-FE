"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";

import Card from "@/components/Card";
import DataTable from "@/components/Table/DataTable";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import EditIcon from "@/components/icons/EditIcon";
import EyeIcon from "@/components/icons/EyeIcon";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import SearchIcon from "@/components/icons/SearchIcon";
import SendIcon from "@/components/icons/SendIcon";
import { XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HrRoutes } from "@/constants/RouterConstants";
import {
  useAdvertStatusAction,
  useGetJobAdvertisements,
} from "@/features/hr/controllers/jobAdvertisementController";
import useDebounce from "@/utils/useDebounce";
import { cn } from "@/lib/utils";

type Advert = {
  id: string;
  title?: string;
  position?: { name?: string } | null;
  job_type?: string;
  duration?: string;
  status?: string;
  number_of_positions?: number;
  application_deadline?: string | null;
  days_until_deadline?: number | null;
  is_active?: boolean;
  locations?: { name?: string }[];
  assessment_plan?: { test: boolean; interview: boolean; label: string };
  applicant_counts?: { total: number; shortlisted: number; selected: number; staff: number } | null;
  stage?: { key: string; label: string } | null;
  project_name?: string;
};

const STATUS_OPTIONS = [
  { id: "all", label: "All statuses" },
  { id: "PUBLISHED", label: "Published" },
  { id: "DRAFT", label: "Draft" },
  { id: "CLOSED", label: "Closed" },
];

const TYPE_OPTIONS = [
  { id: "all", label: "All types" },
  { id: "Internal", label: "Internal only" },
  { id: "Both", label: "Internal & public" },
  { id: "External", label: "Public" },
];

const TYPE_LABEL: Record<string, string> = {
  Internal: "Internal",
  Both: "Internal & Public",
  External: "Public",
};

// AHNi status badge colours (bg-*-50 text-*-500, as on the other HR tables).
const TYPE_STYLE: Record<string, string> = {
  Internal: "bg-purple-50 text-purple-500",
  Both: "bg-blue-50 text-blue-500",
  External: "bg-orange-50 text-orange-500",
};

const STAGE_STYLE: Record<string, string> = {
  draft: "bg-gray-50 text-gray-500",
  receiving: "bg-green-50 text-green-500",
  screening: "bg-sky-50 text-sky-500",
  longlist: "bg-sky-50 text-sky-500",
  shortlist: "bg-blue-50 text-blue-500",
  test: "bg-purple-50 text-purple-500",
  interview: "bg-purple-50 text-purple-500",
  offer: "bg-yellow-50 text-yellow-600",
  completed: "bg-green-50 text-green-500",
  no_applications: "bg-red-50 text-red-500",
  cancelled: "bg-red-50 text-red-500",
};

/** Shown as Closed once the deadline has passed, even if HR hasn't closed it yet. */
const effectiveStatus = (ad: Advert) => {
  const status = (ad.status || "DRAFT").toUpperCase();
  return status === "PUBLISHED" && ad.is_active === false ? "CLOSED" : status;
};

const deadlineText = (ad: Advert) => {
  if (!ad.application_deadline) return { date: "N/A", note: "No deadline set", closed: false };
  const date = format(new Date(ad.application_deadline), "d MMM yyyy");
  const days = ad.days_until_deadline ?? 0;
  const status = effectiveStatus(ad);
  if (status === "CLOSED" || (status === "PUBLISHED" && ad.is_active === false)) {
    return { date, note: "Closed", closed: true };
  }
  if (status === "DRAFT") return { date, note: "Not published", closed: false };
  if (days === 0) return { date, note: "Closes today", closed: false };
  return { date, note: `${days} day${days === 1 ? "" : "s"} left`, closed: false };
};

function ActionList({ ad }: { ad: Advert }) {
  const router = useRouter();
  const { mutate, isPending } = useAdvertStatusAction(ad.id);
  const [confirmClose, setConfirmClose] = useState(false);
  const status = (ad.status || "").toUpperCase();

  const run = (action: "publish" | "close") =>
    mutate(action, {
      onSuccess: () => toast.success(action === "publish" ? "Advert published" : "Advert closed"),
      onError: (e: any) => toast.error(e?.response?.data?.message || `Could not ${action} the advert`),
      onSettled: () => setConfirmClose(false),
    });

  return (
    // Clicks here must not also open the row.
    <div className='flex items-center gap-2' onClick={(e) => e.stopPropagation()}>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant='ghost' className='flex gap-2 py-6' aria-label='Advert actions'>
            <MoreOptionsHorizontalIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent className='w-fit'>
          <div className='flex flex-col items-start justify-between gap-1'>
            <Button
              className='w-full flex items-center justify-start gap-2'
              variant='ghost'
              onClick={() => router.push(`/dashboard/hr/advertisement/${ad.id}`)}
            >
              <EyeIcon />
              View
            </Button>
            <Button
              className='w-full flex items-center justify-start gap-2'
              variant='ghost'
              onClick={() => router.push(`/dashboard/hr/advertisement/create?edit=${ad.id}`)}
            >
              <EditIcon />
              Edit
            </Button>
            {status === "DRAFT" && (
              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
                disabled={isPending}
                onClick={() => run("publish")}
              >
                <SendIcon />
                Publish
              </Button>
            )}
            {status === "PUBLISHED" && (
              <Button
                className='w-full flex items-center justify-start gap-2 text-red-500'
                variant='ghost'
                disabled={isPending}
                onClick={() => setConfirmClose(true)}
              >
                <XCircle size={18} />
                Close Advert
              </Button>
            )}
          </div>
        </PopoverContent>
      </Popover>

      <ConfirmationDialog
        open={confirmClose}
        title='Close this advert?'
        description={`${ad.position?.name || ad.title || "This advert"} will stop taking applications. Candidates already in the process are not affected.`}
        loading={isPending}
        onCancel={() => setConfirmClose(false)}
        onOk={() => run("close")}
      />
    </div>
  );
}

const columns: ColumnDef<Advert>[] = [
  {
    header: "Job Title",
    id: "job_title",
    size: 220,
    cell: ({ row }) => (
      <p className='font-medium text-black dark:text-white'>
        {row.original.position?.name || row.original.title || "Untitled position"}
      </p>
    ),
  },
  {
    header: "Advert Type",
    id: "job_type",
    size: 150,
    cell: ({ row }) => {
      const t = row.original.job_type || "";
      return (
        <Badge className={cn("p-1 rounded-lg whitespace-nowrap", TYPE_STYLE[t] || "bg-gray-50 text-gray-500")}>
          {TYPE_LABEL[t] || t || "N/A"}
        </Badge>
      );
    },
  },
  {
    header: "Location",
    id: "location",
    size: 180,
    cell: ({ row }) =>
      (row.original.locations || []).map((l) => l?.name).filter(Boolean).join(", ") || "N/A",
  },
  {
    header: "Open Positions",
    id: "positions",
    size: 110,
    cell: ({ row }) => <p className='text-center'>{row.original.number_of_positions ?? "N/A"}</p>,
  },
  {
    header: "Deadline",
    id: "deadline",
    size: 130,
    cell: ({ row }) => {
      const d = deadlineText(row.original);
      return (
        <div>
          <p className='whitespace-nowrap'>{d.date}</p>
          <p className={cn("text-xs", d.closed ? "text-red-500" : "")}>{d.note}</p>
        </div>
      );
    },
  },
  {
    header: "Status",
    id: "status",
    size: 170,
    cell: ({ row }) => {
      const ad = row.original;
      const stage = ad.stage || { key: effectiveStatus(ad).toLowerCase(), label: effectiveStatus(ad) };
      return (
        <Badge className={cn("p-1 rounded-lg whitespace-nowrap", STAGE_STYLE[stage.key] || "bg-gray-50 text-gray-500")}>
          {stage.label}
        </Badge>
      );
    },
  },
  {
    header: "Actions",
    id: "actions",
    size: 80,
    cell: ({ row }) => <ActionList ad={row.original} />,
  },
];

const PAGE_SIZE = 10;

const Advertisement = () => {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const debouncedSearch = useDebounce(searchTerm, 500);

  const { data, isLoading } = useGetJobAdvertisements({ search: debouncedSearch, size: 100 });
  const adverts: Advert[] = useMemo(() => data?.data?.results || [], [data]);

  const byType = useMemo(
    () => (typeFilter === "all" ? adverts : adverts.filter((a) => a.job_type === typeFilter)),
    [adverts, typeFilter]
  );
  const countFor = (id: string) =>
    id === "all" ? byType.length : byType.filter((a) => effectiveStatus(a) === id).length;
  const filtered = statusFilter === "all" ? byType : byType.filter((a) => effectiveStatus(a) === statusFilter);

  // Page through the filtered list; back to page 1 whenever the search or a filter changes.
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [debouncedSearch, statusFilter, typeFilter]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className='space-y-6'>
      <div className='flex justify-between items-center'>
        <p className='text-sm text-gray-600'>
          Total Adverts: {adverts.length}
          {filtered.length !== adverts.length && ` (${filtered.length} match your filters)`}
          <span className='ml-2 text-gray-500'>
            (Page {currentPage} of {pageCount})
          </span>
        </p>
        <Link href={HrRoutes.ADVERTISEMENT_ADD}>
          <Button>
            <AddSquareIcon /> Create New
          </Button>
        </Link>
      </div>

      <Card className='space-y-4'>
        <div className='flex flex-wrap items-center justify-start gap-2'>
          <span className='flex items-center w-full sm:w-1/3 px-2 py-2 border rounded-lg'>
            <SearchIcon />
            <input
              className='ml-2 h-6 border-none bg-none focus:outline-none outline-none w-[100%]'
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              type='text'
              placeholder='Search by title or location...'
              aria-label='Search adverts'
            />
          </span>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className='w-[180px]' aria-label='Filter by status'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.label} ({countFor(o.id)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className='w-[180px]' aria-label='Filter by advert type'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TYPE_OPTIONS.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <DataTable
          data={rows}
          columns={columns}
          isLoading={isLoading}
          onRowClick={(row) => router.push(`/dashboard/hr/advertisement/${row.original.id}`)}
          pagination={{
            total: filtered.length,
            pageSize: PAGE_SIZE,
            page: currentPage,
            onChange: (p: number) => setPage(p),
          }}
        />
      </Card>
    </div>
  );
};

export default Advertisement;
