/**
 * Procurement compliance (Shared Services Policies and Procedures Manual v1.8, chapter 4).
 *
 * Hooks for the records and checks the backend keeps in modules/procurements (policy.py,
 * services/compliance_service.py, endpoints/compliance.py): the 4.22 threshold bands, CBA
 * compliance / declarations / shortlist, procurement justifications, supplier due diligence,
 * the vendor selection committee and prequalified vendor list, and purchase order delivery
 * extension / liquidated damages.
 *
 * Errors keep the backend's sentences: use extractProblems(error) to get them as a list.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useGetUserProfile } from "@/features/auth/controllers/userController";

// ---------------------------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------------------------
export type ProcurementMethod = "DIRECT" | "RESTRICTED" | "NATIONAL_OPEN_TENDER" | "REFER_TO_HEAD_OFFICE";

export interface ProcurementBand {
  office: "HQ" | "FIELD";
  label: string;
  amount_label: string;
  lower: string;
  upper: string | null;
  method: ProcurementMethod;
  method_label: string;
  allowed_tender_types: string[];
  min_quotations: number;
  response_working_days: number;
  committee_min: number;
  committee_sizes: number[];
  cba_required: boolean;
  nda_required: boolean;
  minutes_required: boolean;
  advert_min_days: number;
  advert_max_days: number;
  technical_and_financial_evaluation: boolean;
  due_diligence_required: boolean;
  manual_section: string;
  amount?: string | null;
  has_approved_exception?: boolean;
}

export interface ThresholdTable {
  head_office: ProcurementBand[];
  field_office: ProcurementBand[];
  field_referral_limit: string;
  manual: string;
  band?: ProcurementBand;
  has_approved_exception?: boolean;
}

export interface CbaCompliance {
  band: ProcurementBand | null;
  submitted_bids: number;
  committee_size: number;
  shortlisted_bids: string[];
  has_approved_exception: boolean;
  review_problems: string[];
  approval_problems: string[];
  ready_for_review: boolean;
  ready_for_approval: boolean;
}

export interface CbaDeclarationRow {
  user: string;
  name: string;
  signed: boolean;
  has_conflict: boolean;
  conflict_details: string | null;
  declared_at: string | null;
}

export type JustificationType =
  | "SINGLE_SOURCE"
  | "SOLE_SOURCE"
  | "NOTE_TO_FILE"
  | "EMERGENCY_HUMANITARIAN"
  | "EMERGENCY_OPERATIONAL"
  | "SUPPLEMENTARY_ORDER";

export type JustificationStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";

export interface ProcurementJustification {
  id: string;
  justification_type: JustificationType;
  justification_type_display?: string;
  purchase_request: string | null;
  solicitation: string | null;
  purchase_order: string | null;
  vendor: string | null;
  title: string;
  reason: string;
  waived_rules: string | null;
  not_due_to_poor_planning: boolean;
  unintentional_deviation: boolean;
  incident_date: string | null;
  supporting_document: string | null;
  status: JustificationStatus;
  requested_by: string | null;
  requested_by_name: string | null;
  submitted_at: string | null;
  reviewed_by: string | null;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  approved_by: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  decision_comments: string | null;
  is_approved: boolean;
  created_datetime?: string;
  updated_datetime?: string;
}

export type DueDiligenceResult = "PENDING" | "CLEAR" | "ADVERSE";

export interface SupplierDueDiligence {
  id: string;
  vendor: string;
  vendor_name?: string;
  cba: string | null;
  solicitation: string | null;
  purchase_request: string | null;
  debarment_search_done: boolean;
  terrorism_search_done: boolean;
  sam_search_done: boolean;
  performed_by: string | null;
  performed_by_name: string | null;
  performed_on: string | null;
  result: DueDiligenceResult;
  evidence_document: string | null;
  award_value: string | null;
  reference_checks_done: boolean;
  reference_check_notes: string | null;
  notes: string | null;
  is_clear: boolean;
  problems: string[];
  created_datetime?: string;
}

export interface VendorSelectionCommittee {
  id: string;
  name: string;
  financial_year: string | null;
  eoi: string | null;
  members: string[];
  member_names: string[];
  status: "DRAFT" | "APPROVED";
  created_by: string | null;
  approved_by: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  created_datetime?: string;
}

export interface PrequalifiedVendorList {
  id: string;
  title: string;
  committee: string;
  committee_name?: string;
  financial_year: string | null;
  eoi: string | null;
  vendors: string[];
  vendor_names: string[];
  report: string | null;
  report_document: string | null;
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "RETURNED";
  submitted_by: string | null;
  submitted_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  decision_comments: string | null;
  created_datetime?: string;
}

export interface LiquidatedDamages {
  working_days_late: number;
  periods: number;
  percent: string;
  amount: string;
  delivery_due: string | null;
  delivered_on: string | null;
  counted_to: string | null;
  contract_sum: string;
  final: boolean;
}

// ---------------------------------------------------------------------------------------------
// Constants (mirror modules/procurements/policy.py; the backend remains the authority)
// ---------------------------------------------------------------------------------------------
export const FIELD_REFERRAL_LIMIT = 1814000;
export const REFERENCE_CHECK_THRESHOLD = 30000000;
export const MAX_ADVANCE_PAYMENT_PERCENT = 50;
export const PO_VALIDITY_DAYS = 60;
export const VENDOR_SELECTION_COMMITTEE_MIN = 5;
export const EOI_MIN_MONTHS = 1;
export const OPEN_TENDER_ADVERT_MIN_DAYS = 14;
export const OPEN_TENDER_ADVERT_MAX_DAYS = 30;

export const JUSTIFICATION_TYPES: {
  value: JustificationType;
  label: string;
  section: string;
  help: string;
}[] = [
  {
    value: "SINGLE_SOURCE",
    label: "Single source",
    section: "4.5.5",
    help: "Buying from one supplier although others exist (e.g. competition was run but too few bids came in, 4.10.8). Name the supplier and confirm the need does not come from poor planning.",
  },
  {
    value: "SOLE_SOURCE",
    label: "Sole source",
    section: "4.5.4",
    help: "Only one supplier can provide the goods or services (proprietary item, exclusive distributor). Name the supplier.",
  },
  {
    value: "NOTE_TO_FILE",
    label: "Note to file",
    section: "4.23",
    help: "Explains an unintentional, unavoidable deviation from the procedure after it happened. It cannot be used to change a procedure on purpose.",
  },
  {
    value: "EMERGENCY_HUMANITARIAN",
    label: "Emergency procurement (humanitarian)",
    section: "4.24 A",
    help: "A humanitarian emergency that cannot wait for the normal procedure. Not for needs caused by poor planning; an open tender still advertises for 7 days.",
  },
  {
    value: "EMERGENCY_OPERATIONAL",
    label: "Emergency procurement (operational)",
    section: "4.24 B",
    help: "An operational emergency (e.g. breakdown of essential equipment). Not for needs caused by poor planning.",
  },
  {
    value: "SUPPLEMENTARY_ORDER",
    label: "Supplementary purchase order memo",
    section: "4.12",
    help: "Adds to an approved purchase order (more of the same items, same supplier). Reviewed by the Director of Operations, then approved by the Managing Director.",
  },
];

export const justificationTypeLabel = (t?: string | null) => {
  const found = JUSTIFICATION_TYPES.find((j) => j.value === t);
  return found ? `${found.label} (${found.section})` : t || "-";
};

export const naira = (v: unknown, decimals = 2) => {
  const n = Number(v ?? 0);
  if (!isFinite(n)) return "-";
  return `N${n.toLocaleString("en-NG", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
};

// ---------------------------------------------------------------------------------------------
// Response and error helpers
// ---------------------------------------------------------------------------------------------
const ENVELOPE_KEYS = new Set(["status", "message", "data", "error_code", "detail", "error"]);

/** Strip the response envelopes ({status, message, data}) the API wraps around a payload, once
 * or twice (actions answer {status, data} and the renderer wraps that again). */
export function unwrap<T = any>(body: any): T {
  let cur = body;
  for (let i = 0; i < 3; i++) {
    if (
      cur &&
      typeof cur === "object" &&
      !Array.isArray(cur) &&
      "data" in cur &&
      Object.keys(cur).every((k) => ENVELOPE_KEYS.has(k))
    ) {
      cur = cur.data;
    } else {
      break;
    }
  }
  return cur as T;
}

/** The rows of a list response, paginated or not. */
export function unwrapList<T = any>(body: any): T[] {
  const d = unwrap<any>(body);
  if (Array.isArray(d)) return d as T[];
  if (d && Array.isArray(d.results)) return d.results as T[];
  return [];
}

const FIELD_LABELS: Record<string, string> = {
  procurement_policy: "",
  non_field_errors: "",
  closing_date: "Closing date",
  opening_date: "Opening date",
  purchase_order: "Purchase order",
  purchase_request: "Purchase request",
  original_purchase_order: "Original purchase order",
  supplementary_justification: "Supplementary order memo",
  result: "Result",
  committee: "Committee",
  vendor: "Supplier",
  title: "Title",
  reason: "Reason",
};

function humanizeField(field: string) {
  const base = field.replace(/\.\d+$/, "");
  if (base in FIELD_LABELS) return FIELD_LABELS[base];
  const words = base.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** "field: message" (the API's single-message format) as a readable sentence. */
export function cleanMessage(msg: string): string {
  const m = /^([a-z_][a-z0-9_]*(?:\.\d+)?):\s+([\s\S]*)$/.exec(msg.trim());
  if (!m) return msg.trim();
  const label = humanizeField(m[1]);
  return label ? `${label}: ${m[2]}` : m[2];
}

function flatten(v: any): string[] {
  if (v == null) return [];
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(flatten);
  if (typeof v === "object") return Object.values(v).flatMap(flatten);
  return [String(v)];
}

/** The problems a refused request carries, as a list of sentences: the `problems` list of a CBA
 * refusal, the `procurement_policy` field errors, or the message the API returns. */
export function extractProblems(error: any): string[] {
  const res = error?.response;
  const data = res?.data;
  if (!res) {
    return [error?.message || "The request could not be sent. Check your connection and try again."];
  }
  if (!data || typeof data !== "object") {
    return [`The server refused the request (HTTP ${res.status}).`];
  }
  const inner = data.data && typeof data.data === "object" ? data.data : null;
  const problems = data.problems ?? inner?.problems;
  if (Array.isArray(problems) && problems.length) return problems.map(String);
  const policy = data.procurement_policy ?? inner?.procurement_policy;
  if (policy) return flatten(policy);
  const msg = data.message ?? data.detail ?? data.error;
  if (typeof msg === "string" && msg.trim()) return [cleanMessage(msg)];
  if (Array.isArray(msg)) return flatten(msg).map(cleanMessage);
  const fieldErrors = Object.entries(data)
    .filter(([k]) => !ENVELOPE_KEYS.has(k))
    .flatMap(([k, v]) => flatten(v).map((s) => (humanizeField(k) ? `${humanizeField(k)}: ${s}` : s)));
  if (fieldErrors.length) return fieldErrors;
  return [`The server refused the request (HTTP ${res.status}).`];
}

export class ProblemsError extends Error {
  problems: string[];
  status?: number;
  constructor(problems: string[], status?: number) {
    super(problems.join(" "));
    this.problems = problems;
    this.status = status;
  }
}

/** Wrap an axios call so a refusal throws ProblemsError (with the backend's sentences). */
async function call<T>(fn: () => Promise<{ data: any }>): Promise<T> {
  try {
    const res = await fn();
    return res.data as T;
  } catch (e: any) {
    throw new ProblemsError(extractProblems(e), e?.response?.status);
  }
}

export const problemsOf = (e: unknown): string[] =>
  e instanceof ProblemsError ? e.problems : extractProblems(e);

const BASE = "procurements/";

function toBody(payload: Record<string, any>, fileKeys: string[] = []): any {
  const hasFile = fileKeys.some((k) => payload[k] instanceof File);
  if (!hasFile) {
    const clean: Record<string, any> = {};
    Object.entries(payload).forEach(([k, v]) => {
      if (fileKeys.includes(k)) return;
      clean[k] = v === "" ? null : v;
    });
    return clean;
  }
  const fd = new FormData();
  Object.entries(payload).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "") return;
    if (Array.isArray(v)) v.forEach((x) => fd.append(k, String(x)));
    else if (v instanceof File) fd.append(k, v);
    else fd.append(k, typeof v === "boolean" ? (v ? "true" : "false") : String(v));
  });
  return fd;
}

// ---------------------------------------------------------------------------------------------
// Current user's role (policy.is_managing_director / is_management, by position name)
// ---------------------------------------------------------------------------------------------
const MD_POSITION_NAMES = ["managing director", "md", "md/ceo", "chief executive officer", "ceo"];
const MANAGEMENT_KEYWORDS = ["managing director", "director", "ceo"];

export const useProcurementRole = () => {
  const { data, isLoading } = useGetUserProfile();
  const user: any = (data as any)?.data ?? data;
  const position = String(user?.position?.name ?? user?.position ?? "").trim().toLowerCase();
  const department = String(user?.department?.name ?? user?.department ?? "").trim().toLowerCase();
  // The backend also counts the position the approval thresholds give the MD level; position
  // names cover the usual case, and the backend refuses anyone else in any event.
  // the server says who is MD / management (it also counts the position the approval thresholds put
  // at MD level, e.g. "MD, Chief of Party"); position names are the fallback
  const isMD = typeof user?.is_managing_director === "boolean" ? user.is_managing_director : MD_POSITION_NAMES.includes(position);
  const isManagement = typeof user?.is_management === "boolean"
    ? user.is_management || isMD
    : isMD || MANAGEMENT_KEYWORDS.some((k) => position.includes(k));
  const isProcurement = position.includes("procurement") || department.includes("procurement");
  return {
    isLoading,
    userId: user?.id as string | undefined,
    name: [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email,
    positionName: user?.position?.name ?? user?.position ?? "",
    isMD,
    isManagement,
    isProcurement,
  };
};

// ---------------------------------------------------------------------------------------------
// 4.22 thresholds
// ---------------------------------------------------------------------------------------------
export const useProcurementThresholds = (
  params: { purchase_request?: string | null; amount?: string | number | null; location?: string | null } = {},
  enabled = true
) => {
  const query: Record<string, string> = {};
  if (params.purchase_request) query.purchase_request = String(params.purchase_request);
  else if (params.amount !== undefined && params.amount !== null && params.amount !== "") {
    query.amount = String(params.amount);
    if (params.location) query.location = String(params.location);
  }
  return useQuery<ThresholdTable>({
    queryKey: ["procurement-thresholds", query],
    queryFn: async () => unwrap<ThresholdTable>(await call(() => AxiosWithToken.get(`${BASE}procurement-thresholds/`, { params: query }))),
    enabled,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
};

export interface LocationOption {
  id: string;
  name: string;
  location_type?: string | null;
  state?: string | null;
}

/** Config locations with their type (HQ = Head Office, anything else is a field office). */
export const useProcurementLocations = () =>
  useQuery<LocationOption[]>({
    queryKey: ["procurement-locations"],
    queryFn: async () =>
      unwrapList<LocationOption>(await call(() => AxiosWithToken.get("config/locations/", { params: { page: 1, size: 500 } }))),
    refetchOnWindowFocus: false,
    staleTime: 5 * 60_000,
  });

export const isHeadOffice = (loc?: LocationOption | null) => !loc || loc.location_type === "HQ";

// ---------------------------------------------------------------------------------------------
// CBA
// ---------------------------------------------------------------------------------------------
export const useCbaCompliance = (cbaId?: string, enabled = true) =>
  useQuery<CbaCompliance>({
    queryKey: ["cba-compliance", cbaId],
    queryFn: async () => unwrap<CbaCompliance>(await call(() => AxiosWithToken.get(`${BASE}cba/${cbaId}/compliance/`))),
    enabled: enabled && !!cbaId,
    refetchOnWindowFocus: false,
  });

export const useCbaDeclarations = (cbaId?: string, enabled = true) =>
  useQuery<CbaDeclarationRow[]>({
    queryKey: ["cba-declarations", cbaId],
    queryFn: async () => {
      const d = unwrap<any>(await call(() => AxiosWithToken.get(`${BASE}cba/${cbaId}/declarations/`)));
      return Array.isArray(d) ? d : [];
    },
    enabled: enabled && !!cbaId,
    refetchOnWindowFocus: false,
  });

const invalidateCba = (qc: ReturnType<typeof useQueryClient>, cbaId?: string) => {
  qc.invalidateQueries({ queryKey: ["cba-compliance", cbaId] });
  qc.invalidateQueries({ queryKey: ["cba-declarations", cbaId] });
  qc.invalidateQueries({ queryKey: ["cba", cbaId] });
  qc.invalidateQueries({ queryKey: ["cbas"] });
};

export const useSignCbaDeclaration = (cbaId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      agrees_confidentiality: boolean;
      has_conflict: boolean;
      conflict_details?: string;
      signature?: string;
    }) => unwrap<CbaDeclarationRow[]>(await call(() => AxiosWithToken.post(`${BASE}cba/${cbaId}/declarations/`, payload))),
    onSuccess: () => invalidateCba(qc, cbaId),
  });
};

export const useBuildCbaShortlist = (cbaId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const body = await call<any>(() => AxiosWithToken.post(`${BASE}cba/${cbaId}/shortlist/`, {}));
      const inner = body?.data && typeof body.data === "object" && !Array.isArray(body.data) && "message" in body.data ? body.data : body;
      return { message: String(inner?.message || body?.message || "Shortlist built."), rows: unwrapList<any>(inner) };
    },
    onSuccess: () => invalidateCba(qc, cbaId),
  });
};

export const useUpdateCbaMinutes = (cbaId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (minutes_document: string | null) =>
      unwrap<any>(await call(() => AxiosWithToken.patch(`${BASE}cba/${cbaId}/`, { minutes_document }))),
    onSuccess: () => invalidateCba(qc, cbaId),
  });
};

/** A bid submission (to find the supplier of the CBA's recommended bid). */
export const useBidSubmission = (bidId?: string | null) =>
  useQuery<any>({
    queryKey: ["compliance-bid-submission", bidId],
    queryFn: async () => unwrap<any>(await call(() => AxiosWithToken.get(`${BASE}manual-bid/${bidId}/`))),
    enabled: !!bidId,
    refetchOnWindowFocus: false,
  });

/** The committee size rule a member must meet before evaluating (evaluation_start_problems). */
export function committeeSizeProblem(c?: CbaCompliance | null): string | null {
  const band = c?.band;
  if (!c || !band || !band.committee_min || c.has_approved_exception) return null;
  const n = c.committee_size;
  if (band.committee_sizes?.length && !band.committee_sizes.includes(n))
    return `This procurement needs a procurement committee of ${band.committee_sizes.join(" or ")} members; this CBA has ${n} (Manual 4.14, 4.22).`;
  if (n < band.committee_min)
    return `This procurement needs a procurement committee of at least ${band.committee_min} members; this CBA has ${n} (Manual 4.14, 4.22).`;
  return null;
}

/** POST a CBA workflow action (submit_for_review, approve, ...) keeping the `problems` list of a
 * refusal (Manual 4.8 - 4.10, 4.14, 4.22). */
export const postCbaAction = (cbaId: string, action: string, payload: Record<string, any> = {}) =>
  call<any>(() => AxiosWithToken.post(`${BASE}cba/${cbaId}/${action}/`, payload));

// ---------------------------------------------------------------------------------------------
// Generic list / record helpers for the compliance viewsets
// ---------------------------------------------------------------------------------------------
type Filters = Record<string, string | number | undefined | null>;

const cleanFilters = (f: Filters = {}) =>
  Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== null && v !== ""));

const listHook = <T,>(resource: string) =>
  (filters: Filters = {}, enabled = true) =>
    useQuery<T[]>({
      queryKey: [resource, cleanFilters(filters)],
      queryFn: async () =>
        unwrapList<T>(await call(() => AxiosWithToken.get(`${BASE}${resource}/`, { params: { size: 200, ...cleanFilters(filters) } }))),
      enabled,
      refetchOnWindowFocus: false,
    });

const detailHook = <T,>(resource: string) =>
  (id?: string, enabled = true) =>
    useQuery<T>({
      queryKey: [resource, "detail", id],
      queryFn: async () => unwrap<T>(await call(() => AxiosWithToken.get(`${BASE}${resource}/${id}/`))),
      enabled: enabled && !!id,
      refetchOnWindowFocus: false,
    });

const saveHook = <T,>(resource: string, fileKeys: string[] = []) =>
  () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: async ({ id, payload }: { id?: string; payload: Record<string, any> }) => {
        const body = toBody(payload, fileKeys);
        const res = await call<any>(() =>
          id ? AxiosWithToken.patch(`${BASE}${resource}/${id}/`, body) : AxiosWithToken.post(`${BASE}${resource}/`, body)
        );
        return unwrap<T>(res);
      },
      onSuccess: () => qc.invalidateQueries({ queryKey: [resource] }),
    });
  };

const actionHook = <T,>(resource: string) =>
  () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: async ({ id, action, payload }: { id: string; action: string; payload?: Record<string, any> }) => {
        const body = await call<any>(() => AxiosWithToken.post(`${BASE}${resource}/${id}/${action}/`, payload || {}));
        const inner = unwrap<any>(body);
        const message = body?.message || body?.data?.message || inner?.message;
        return { message: typeof message === "string" ? message : "", record: (inner?.data ?? inner) as T };
      },
      onSuccess: () => qc.invalidateQueries({ queryKey: [resource] }),
    });
  };

const deleteHook = (resource: string) =>
  () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => call<any>(() => AxiosWithToken.delete(`${BASE}${resource}/${id}/`)),
      onSuccess: () => qc.invalidateQueries({ queryKey: [resource] }),
    });
  };

// Justifications (4.5.4, 4.5.5, 4.12, 4.23, 4.24)
const J = "procurement-justifications";
export const useJustifications = listHook<ProcurementJustification>(J);
export const useJustification = detailHook<ProcurementJustification>(J);
export const useSaveJustification = saveHook<ProcurementJustification>(J, ["supporting_document_file"]);
export const useJustificationAction = actionHook<ProcurementJustification>(J);
export const useDeleteJustification = deleteHook(J);

// Supplier due diligence (4.10.10, 4.22)
const DD = "supplier-due-diligence";
export const useDueDiligenceList = listHook<SupplierDueDiligence>(DD);
export const useDueDiligence = detailHook<SupplierDueDiligence>(DD);
export const useSaveDueDiligence = saveHook<SupplierDueDiligence>(DD, ["evidence_file"]);
export const useDeleteDueDiligence = deleteHook(DD);

// Vendor selection committee and prequalified vendor list (4.19)
const VSC = "vendor-selection-committees";
export const useVendorSelectionCommittees = listHook<VendorSelectionCommittee>(VSC);
export const useVendorSelectionCommittee = detailHook<VendorSelectionCommittee>(VSC);
export const useSaveVendorSelectionCommittee = saveHook<VendorSelectionCommittee>(VSC);
export const useVendorSelectionCommitteeAction = actionHook<VendorSelectionCommittee>(VSC);

const PVL = "prequalified-vendor-lists";
export const usePrequalifiedVendorLists = listHook<PrequalifiedVendorList>(PVL);
export const usePrequalifiedVendorList = detailHook<PrequalifiedVendorList>(PVL);
export const useSavePrequalifiedVendorList = saveHook<PrequalifiedVendorList>(PVL, ["report_file"]);
export const usePrequalifiedVendorListAction = actionHook<PrequalifiedVendorList>(PVL);

// ---------------------------------------------------------------------------------------------
// Purchase orders (4.11, 4.12, 4.16, 4.17, 4.21)
// ---------------------------------------------------------------------------------------------
export const usePurchaseOrderLiquidatedDamages = (poId?: string, enabled = true) =>
  useQuery<LiquidatedDamages>({
    queryKey: ["po-liquidated-damages", poId],
    queryFn: async () => unwrap<LiquidatedDamages>(await call(() => AxiosWithToken.get(`${BASE}purchase-order/${poId}/liquidated-damages/`))),
    enabled: enabled && !!poId,
    refetchOnWindowFocus: false,
  });

export const useExtendPurchaseOrderDelivery = (poId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { revised_delivery_date: string; reason: string }) => {
      const body = await call<any>(() => AxiosWithToken.post(`${BASE}purchase-order/${poId}/extend-delivery/`, payload));
      const inner = unwrap<any>(body);
      return { message: String(inner?.detail || body?.detail || body?.message || "Delivery extended."), liquidated_damages: inner?.liquidated_damages };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["po-liquidated-damages", poId] });
      qc.invalidateQueries({ queryKey: ["purchase-order", poId] });
      qc.invalidateQueries({ queryKey: ["purchase-orders"] });
    },
  });
};

/** PATCH a purchase order's own fields, keeping the backend's policy problems on refusal. */
export const usePatchPurchaseOrder = (poId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, any>) =>
      unwrap<any>(await call(() => AxiosWithToken.patch(`${BASE}purchase-order/${poId}/`, payload))),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-order", poId] });
      qc.invalidateQueries({ queryKey: ["purchase-orders"] });
    },
  });
};

/** POST a new purchase order; a refusal throws ProblemsError with the policy problems. */
export const createPurchaseOrderWithPolicy = (payload: Record<string, any>) =>
  call<any>(() => AxiosWithToken.post(`${BASE}purchase-order/`, payload));

/** POST a new solicitation; a refusal throws ProblemsError with the policy problems. */
export const createSolicitationWithPolicy = (payload: Record<string, any>) =>
  call<any>(() => AxiosWithToken.post(`${BASE}solicitations/`, payload));

/** PATCH a purchase request (e.g. its off-plan justification, Manual 4.3). */
export const usePatchPurchaseRequest = (prId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, any>) =>
      unwrap<any>(await call(() => AxiosWithToken.patch(`${BASE}purchase-request/${prId}/`, payload))),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-request", prId] });
      qc.invalidateQueries({ queryKey: ["purchase-requests"] });
      qc.invalidateQueries({ queryKey: ["purchaseRequest"] });
    },
  });
};

// The Procurement Unit accepts an approved PR (lead time starts) or returns it to the requester;
// the requester sends a returned PR back.
export const useProcurementDecision = (prId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ decision, reason }: { decision: "accept" | "return" | "resubmit"; reason?: string }) =>
      unwrap<any>(await call(() => AxiosWithToken.post(`${BASE}purchase-request/${prId}/procurement-${decision}/`, reason ? { reason } : {}))),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-request", prId] });
      qc.invalidateQueries({ queryKey: ["purchase-requests"] });
      qc.invalidateQueries({ queryKey: ["purchaseRequest"] });
    },
  });
};

// Small lookups used by the compliance forms
export const useVendorOptions = () =>
  useQuery<{ id: string; company_name: string; status?: string }[]>({
    queryKey: ["compliance-vendor-options"],
    queryFn: async () => unwrapList<any>(await call(() => AxiosWithToken.get(`${BASE}vendors/`, { params: { page: 1, size: 1000 } }))),
    refetchOnWindowFocus: false,
    staleTime: 5 * 60_000,
  });

export const useStaffOptions = () =>
  useQuery<{ id: string; first_name?: string; last_name?: string; email?: string; position?: any; department?: any }[]>({
    queryKey: ["compliance-staff-options"],
    queryFn: async () => {
      const all = unwrapList<any>(await call(() => AxiosWithToken.get("users/", { params: { page: 1, size: 1000 } })));
      // AHNi staff only: supplier and consultant portal accounts never sit on committees or sign off
      const external = ["VENDOR", "CONSULTANT", "FACILITATOR", "ADHOC_STAFF"];
      const byType = all.filter((u) => u?.user_type && !external.includes(String(u.user_type).toUpperCase()));
      if (all.some((u) => u?.user_type)) return byType;
      return all.some((u) => u?.position) ? all.filter((u) => u?.position) : all;
    },
    refetchOnWindowFocus: false,
    staleTime: 5 * 60_000,
  });

export const staffName = (u: any) =>
  [u?.first_name, u?.last_name].filter(Boolean).join(" ") || u?.name || u?.email || "-";

export const useRecordOptions = (resource: "purchase-request" | "solicitations" | "purchase-order" | "cba", enabled = true) =>
  useQuery<any[]>({
    queryKey: ["compliance-record-options", resource],
    queryFn: async () => unwrapList<any>(await call(() => AxiosWithToken.get(`${BASE}${resource}/`, { params: { page: 1, size: 500 } }))),
    enabled,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });

export const useFinancialYearOptions = () =>
  useQuery<{ id: string; year: string }[]>({
    queryKey: ["compliance-financial-years"],
    queryFn: async () => unwrapList<any>(await call(() => AxiosWithToken.get("config/financial-year/", { params: { page: 1, size: 100 } }))),
    refetchOnWindowFocus: false,
    staleTime: 5 * 60_000,
  });

export const useEoiOptions = () =>
  useQuery<any[]>({
    queryKey: ["compliance-eoi-options"],
    queryFn: async () => unwrapList<any>(await call(() => AxiosWithToken.get(`${BASE}eoi/`, { params: { page: 1, size: 500 } }))),
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
