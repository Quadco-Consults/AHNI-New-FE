"use client";

import { useEffect, useMemo, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Card from "@/components/Card";
import DataTable from "@/components/Table/DataTable";
import EyeIcon from "@/components/icons/EyeIcon";
import SendIcon from "@/components/icons/SendIcon";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PipelineCandidate } from "@/features/hr/controllers/offerPipelineController";
import { useOfferPipeline, useSendPreboardingForm } from "@/features/hr/controllers/offerPipelineController";
import CandidateOfferDialog from "./CandidateOfferDialog";
import { NEXT_STEP, STAGE_STYLES, formatDateTime } from "./stages";

const STEPS = [
  "Selected",
  "Pre-boarding form",
  "Due diligence",
  "Offer accepted (by e-mail)",
  "Terms & onboarding form",
  "Staff",
];

// Stage chips for the all-adverts list (HR → Onboarding).
const STAGE_FILTERS: { id: string; label: string; statuses: string[] }[] = [
  { id: "all", label: "All", statuses: [] },
  { id: "selected", label: "Selected", statuses: ["ACCEPTED"] },
  { id: "preboarding", label: "Pre-boarding", statuses: ["PRE_BOARDING"] },
  { id: "diligence", label: "Due diligence", statuses: ["PREBOARDING_SUBMITTED"] },
  { id: "offer", label: "Offer accepted", statuses: ["OFFER_ACCEPTED"] },
  { id: "onboarding", label: "Onboarding", statuses: ["ONBOARDING", "ONBOARDING_SUBMITTED"] },
  { id: "staff", label: "Staff", statuses: ["HIRED"] },
];

/**
 * Candidates selected for a job, through pre-boarding and onboarding to staff.
 * With `id`: one advert's tab. Without: every advert (HR → Onboarding), with an
 * Advert column and stage / advert filters.
 */
const OfferOnboardingTab = ({ id }: { id?: string }) => {
  const allAdverts = !id;
  const { data: all = [], isLoading, isError, refetch } = useOfferPipeline(id ?? null);
  const send = useSendPreboardingForm();
  const [openId, setOpenId] = useState<string | null>(null);
  // ?stage=selected (linked from HR → Selection) opens on that chip.
  const [stage, setStage] = useState(() => {
    if (!allAdverts || typeof window === "undefined") return "all";
    const s = new URLSearchParams(window.location.search).get("stage");
    return STAGE_FILTERS.some((f) => f.id === s) ? (s as string) : "all";
  });
  const [advert, setAdvert] = useState("all");

  const adverts = useMemo(() => {
    const seen = new Map<string, string>();
    all.forEach((c) => c.advertisement_id && seen.set(c.advertisement_id, c.advertisement_title || c.position_applied));
    return Array.from(seen, ([value, label]) => ({ value, label }));
  }, [all]);
  const byAdvert = advert === "all" ? all : all.filter((c) => c.advertisement_id === advert);
  const countFor = (f: (typeof STAGE_FILTERS)[number]) =>
    f.id === "all" ? byAdvert.length : byAdvert.filter((c) => f.statuses.includes(c.status)).length;
  const active = STAGE_FILTERS.find((f) => f.id === stage) || STAGE_FILTERS[0];
  const candidates = active.id === "all" ? byAdvert : byAdvert.filter((c) => active.statuses.includes(c.status));
  // DataTable shows 10 rows per page; page through the filtered list.
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [stage, advert]);
  const pageRows = candidates.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const open = all.find((c) => c.id === openId) || null;

  const when = (c: (typeof candidates)[number]) =>
    c.status === "PRE_BOARDING"
      ? `Sent ${formatDateTime(c.preboarding_sent_at)}`
      : c.status === "PREBOARDING_SUBMITTED"
      ? `Received ${formatDateTime(c.preboarding_submitted_at)}`
      : c.status === "OFFER_ACCEPTED"
      ? `Accepted ${c.offer_accepted_date}`
      : c.status === "ONBOARDING"
      ? c.onboarding?.terms_accepted_at
        ? "Terms accepted"
        : `Sent ${formatDateTime(c.onboarding?.onboarding_sent_at)}`
      : c.status === "ONBOARDING_SUBMITTED"
      ? `Submitted ${formatDateTime(c.onboarding?.onboarding_submitted_at)}`
      : c.status === "HIRED"
      ? c.onboarding?.staff?.account_created
        ? `Account: ${c.onboarding.staff.work_email}`
        : "Awaiting ERP account (IT)"
      : "";

  const columns: ColumnDef<PipelineCandidate>[] = [
    {
      header: "Candidate",
      id: "candidate",
      size: 220,
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-black dark:text-white">{row.original.applicant_name}</p>
          <p className="text-xs">{row.original.applicant_email}</p>
        </div>
      ),
    },
    ...(allAdverts
      ? [
          {
            header: "Job Title",
            id: "advert",
            size: 180,
            cell: ({ row }: { row: { original: PipelineCandidate } }) =>
              row.original.advertisement_title || row.original.position_applied || "N/A",
          } as ColumnDef<PipelineCandidate>,
        ]
      : []),
    {
      header: "Stage",
      id: "stage",
      size: 170,
      cell: ({ row }) => (
        <div>
          <Badge className={cn("p-1 rounded-lg whitespace-nowrap", STAGE_STYLES[row.original.status] || "bg-gray-50 text-gray-500")}>
            {row.original.status_label}
          </Badge>
          {when(row.original) && <p className="mt-1 text-xs">{when(row.original)}</p>}
        </div>
      ),
    },
    {
      header: "Due Diligence",
      id: "due_diligence",
      size: 120,
      cell: ({ row }) => {
        const c = row.original;
        if (!["PREBOARDING_SUBMITTED", "OFFER_ACCEPTED"].includes(c.status)) return "N/A";
        const done = c.due_diligence.items.filter((i) => ["DONE", "NOT_APPLICABLE"].includes(i.status)).length;
        return (
          <span className="flex items-center gap-1">
            {done}/{c.due_diligence.items.length}
            {c.due_diligence.concerns.length > 0 && (
              <AlertTriangle className="h-4 w-4 text-red-500" aria-label="Concern recorded" />
            )}
          </span>
        );
      },
    },
    {
      header: "Next Step",
      id: "next_step",
      size: 180,
      cell: ({ row }) => NEXT_STEP[row.original.status] ?? "",
    },
    {
      header: "Actions",
      id: "actions",
      size: 80,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" className="flex gap-2 py-6" aria-label="Candidate actions">
                <MoreOptionsHorizontalIcon />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-fit">
              <div className="flex flex-col items-start justify-between gap-1">
                <Button
                  className="w-full flex items-center justify-start gap-2"
                  variant="ghost"
                  onClick={() => setOpenId(row.original.id)}
                >
                  <EyeIcon />
                  View
                </Button>
                {row.original.status === "ACCEPTED" && (
                  <Button
                    className="w-full flex items-center justify-start gap-2"
                    variant="ghost"
                    disabled={send.isPending}
                    onClick={() => send.mutate(row.original.id)}
                  >
                    <SendIcon />
                    Send Pre-boarding Form
                  </Button>
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">{allAdverts ? "Pre-boarding & Onboarding" : "Offer & Onboarding"}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {allAdverts ? "Everyone selected for a job, across all adverts. " : "Candidates selected for this advert. "}
          Open a candidate to send the pre-boarding form, do due diligence, record
          the offer acceptance, send the terms &amp; onboarding form and approve it.{" "}
          <a href="/dashboard/hr/employment-terms" className="text-primary hover:underline">
            Edit the terms &amp; conditions
          </a>
        </p>
        <ol className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
          {STEPS.map((s, i) => (
            <li key={s} className="rounded-full border px-2 py-0.5">
              {i + 1}. {s}
            </li>
          ))}
        </ol>
      </div>

      <Card className="space-y-4">
        {allAdverts && (
          <div className="flex flex-wrap items-center justify-start gap-2">
            <Select value={stage} onValueChange={setStage}>
              <SelectTrigger className="w-[200px]" aria-label="Filter by stage">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STAGE_FILTERS.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.id === "all" ? "All stages" : f.label} ({countFor(f)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={advert} onValueChange={setAdvert}>
              <SelectTrigger className="w-[240px]" aria-label="Filter by advert">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All adverts</SelectItem>
                {adverts.map((a) => (
                  <SelectItem key={a.value} value={a.value}>
                    {a.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-gray-600">Candidates: {candidates.length}</p>
          </div>
        )}

        {isError ? (
          <div className="text-center py-8 border rounded-md space-y-2">
            <p className="text-red-500">The candidates couldn&apos;t be loaded.</p>
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <DataTable
            data={pageRows}
            columns={columns}
            isLoading={isLoading}
            onRowClick={(row) => setOpenId(row.original.id)}
            pagination={{ total: candidates.length, pageSize: PAGE_SIZE, page, onChange: (p: number) => setPage(p) }}
          />
        )}
      </Card>

      <CandidateOfferDialog candidate={open} onOpenChange={(o) => !o && setOpenId(null)} />
    </div>
  );
};

export default OfferOnboardingTab;
