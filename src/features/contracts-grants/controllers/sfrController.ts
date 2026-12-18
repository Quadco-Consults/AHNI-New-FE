/**
 * Sub-recipient Financial Reports (AHNi Shared Services Manual md 692-760), backend
 * modules/contract_grants/endpoints/sub_grants/sfr.py and sfr_service.py.
 */
import { apiResource, useApiGet } from "@/lib/apiResource";
import type { Tone } from "@/components/workflow/RecordUi";

export type SfrStatus = "DRAFT" | "RECEIVED" | "QUERIED" | "PROGRAMS_REVIEWED" | "FINANCE_REVIEWED" | "DOF_APPROVED" | "SIGNED";

export type SfrLine = {
  id?: string;
  line_code: string;
  description: string;
  budget: string;
  previously_reported?: string;
  this_period: string;
  cumulative?: string;
  balance?: string;
};

export type Signer = { by: string | null; on: string | null; position?: string | null };

export type Sfr = {
  id: string;
  sfr_number: string;
  award: string;
  award_label: string;
  recipient_type: "NON_GOVERNMENTAL" | "GOVERNMENTAL";
  period_start: string;
  period_end: string;
  due_date: string | null;
  currency: string;
  status: SfrStatus;
  status_display: string;
  received_date: string | null;
  /** Set when the sub-recipient sent it on the partner portal */
  submitted_by_partner_at?: string | null;
  /** Paying back the approved spending (set when the DoF approves) */
  payment?: {
    state: "none" | "due" | "requested" | "paid";
    due_ngn: string | null;
    disbursement: string | null;
    paid_date: string | null;
    prefill: { amount_usd: string | null; amount_ngn: string; exchange_rate: string | null } | null;
    sub_grant: string;
    payee: string;
  };
  funds_received_this_period: string;
  opening_cash: string;
  narrative_report: string | null;
  supporting_documents: string | null;
  notes: string;
  query_note: string;
  lines: SfrLine[];
  totals: { budget: string; expended_this_period: string; cumulative: string; closing_cash: string };
  signers: { received: Signer; programs: Signer; finance: Signer; dof: Signer; monitor: Signer };
  finance_checks: { field: string; label: string; done: boolean }[];
  created_datetime: string;
};

export type TrackerRow = {
  award: string;
  award_label: string;
  start: string | null;
  end: string | null;
  ceiling_ngn: string;
  ceiling_usd: string;
  obligated: string;
  paid: string;
  reported_expenses: string;
  advance_outstanding: string;
  last_reported_month: string | null;
  sfrs_overdue: number;
  payments_held: boolean;
};

export type OverdueRow = {
  award: string;
  award_label: string;
  period_start: string;
  period_end: string;
  due_date: string;
  days_late: number;
};

export const SFR_STATUSES: { value: SfrStatus; label: string }[] = [
  { value: "DRAFT", label: "Prepared by Finance" },
  { value: "RECEIVED", label: "Received from the sub-recipient" },
  { value: "QUERIED", label: "Sent back for correction" },
  { value: "PROGRAMS_REVIEWED", label: "Reviewed by Programs / C&G" },
  { value: "FINANCE_REVIEWED", label: "Reviewed by Finance" },
  { value: "DOF_APPROVED", label: "Approved by the Director of Finance" },
  { value: "SIGNED", label: "Signed by the sub-award monitor" },
];

export const SFR_TONES: Record<string, Tone> = {
  DRAFT: "outline",
  RECEIVED: "info",
  QUERIED: "warning",
  PROGRAMS_REVIEWED: "underReview",
  FINANCE_REVIEWED: "underReview",
  DOF_APPROVED: "pending",
  SIGNED: "approved",
};

export const RECIPIENT_TYPES = [
  { value: "NON_GOVERNMENTAL", label: "Non-governmental (submits its own SFR)" },
  { value: "GOVERNMENTAL", label: "Governmental (AHNi prepares it from its books)" },
];

export const EDITABLE: SfrStatus[] = ["DRAFT", "RECEIVED", "QUERIED"];

export const sfrs = apiResource<Sfr>("contract-grants/sfrs/");
export const useSubAwardTracker = () => useApiGet<TrackerRow[]>("contract-grants/sub-award-tracker/");
export const useOverdueSfrs = () => useApiGet<OverdueRow[]>("contract-grants/sfrs/outstanding/");

/** "January 2026" for a period. */
export const monthLabel = (d?: string | null) => {
  if (!d) return "-";
  const x = new Date(`${d.slice(0, 10)}T12:00:00`);
  return isNaN(x.getTime()) ? d : x.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
};
