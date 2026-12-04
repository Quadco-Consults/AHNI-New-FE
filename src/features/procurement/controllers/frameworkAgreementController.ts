/**
 * Framework agreements (Shared Services manual 4.5.7), backend
 * modules/procurements/endpoints/compliance.py FrameworkAgreementViewSet: agreed unit prices, lead
 * times and terms with a supplier for up to a year; purchase orders under it are call-offs.
 */
import { apiResource } from "@/lib/apiResource";
import type { Tone } from "@/components/workflow/RecordUi";

export type FrameworkAgreementItem = { id?: string; item?: string | null; description: string; uom: string; unit_price: string };

export type FrameworkAgreement = {
  id: string;
  agreement_number: string;
  vendor: string;
  vendor_name: string;
  title: string;
  category: string;
  scope_of_work: string;
  start_date: string;
  end_date: string;
  ceiling_amount: string;
  ordered: string;
  remaining: string;
  delivery_lead_time: string;
  delivery_locations: string;
  warranty: string;
  payment_terms: string;
  key_terms: string;
  solicitation?: string | null;
  cba?: string | null;
  document?: string | null;
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED" | "TERMINATED";
  status_display: string;
  items: FrameworkAgreementItem[];
  requested_by: string;
  requested_by_name?: string | null;
  approved_by_name?: string | null;
  approved_at?: string | null;
  decision_comment?: string;
};

export const FA_CATEGORIES = [
  "Travel agent",
  "Cleaning services",
  "Transport",
  "Vehicle maintenance",
  "Equipment maintenance",
  "Catering",
  "Hotel services",
  "Insurance",
  "Pharmaceuticals",
  "Stationery",
  "Haulage",
  "Proprietary",
  "Other",
];

export const FA_TONES: Record<string, Tone> = {
  DRAFT: "outline",
  SUBMITTED: "underReview",
  APPROVED: "approved",
  REJECTED: "rejected",
  TERMINATED: "warning",
};

export const frameworkAgreements = apiResource<FrameworkAgreement>("procurements/framework-agreements/");

/** Approved agreements in force today for a supplier (for purchase order call-offs). */
export const useActiveFrameworkAgreements = (vendor?: string | null) =>
  frameworkAgreements.useList({ active: "true", vendor: vendor || "" }, !!vendor);

/** True when an approved agreement is within its dates today. */
export const isInForce = (fa: Pick<FrameworkAgreement, "status" | "start_date" | "end_date">) => {
  const d = new Date();
  const t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return fa.status === "APPROVED" && fa.start_date <= t && fa.end_date >= t;
};
