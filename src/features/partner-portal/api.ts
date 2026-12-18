/**
 * Partner portal: organisations that apply for AHNi sub-grants and, once awarded, report on them.
 * Its own sign-in (partner_* keys in localStorage), separate from staff, vendor and consultant sessions.
 */
import axios, { AxiosError } from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const raw = process.env.NEXT_PUBLIC_BASE_URL || "http://127.0.0.1:8000/api/v1/";
const baseURL = raw.endsWith("/") ? raw : `${raw}/`;

const ACCESS = "partner_access_token";
const REFRESH = "partner_refresh_token";
const PROFILE = "partner_profile";

// ---------------------------------------------------------------- types
export interface PartnerProfile {
  user_id: string;
  email: string;
  contact_name: string;
  contact_designation: string;
  partner: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    website: string | null;
  };
}

export interface SubGrantAdvert {
  id: string;
  reference: string;
  title: string;
  award_type: string;
  tender_type: string;
  status: string;
  status_display: string;
  project: string | null;
  business_unit: string | null;
  locations: string[];
  project_description: { narrative: string; goal: string; expected_results: string };
  implementation_start: string | null;
  implementation_end: string | null;
  submission_start_date: string | null;
  submission_end_date: string | null;
  closing_date: string | null;
  accepting_applications: boolean;
  not_accepting_reason: string;
  suggested_documents: string[];
  organisation_types: { value: string; label: string }[];
  my_application?: { id: string; status: string; status_display: string } | null;
  prefill?: Record<string, string>;
}

export interface ApplicationSummary {
  id: string;
  reference: string;
  sub_grant: { id: string; title: string; award_type: string; closing_date: string | null; status_display: string };
  status: string;
  status_display: string;
  submitted_on: string;
  submitted_via_portal: boolean;
  award_id: string | null;
}

export interface ApplicationDetail extends ApplicationSummary {
  can_add_documents: boolean;
  details: Record<string, string | boolean>;
  documents: { id: string; name: string; url: string | null; uploaded_on: string }[];
}

export interface SFRSummary {
  id: string;
  award_id: string;
  sfr_number: string;
  period_start: string;
  period_end: string;
  due_date: string | null;
  currency: string;
  status: string;
  status_display: string;
  overdue: boolean;
  can_edit: boolean;
  governmental: boolean;
  query_note: string;
  submitted_on: string | null;
  /** What AHNi pays back for this report once the Director of Finance approves it */
  payment: { state: "due" | "requested" | "paid"; due_ngn: string | null; amount_ngn: string | null; paid_on: string | null } | null;
}

export interface SFRLine {
  id: string;
  line_code: string;
  description: string;
  budget: string;
  previously_reported: string;
  this_period: string;
  cumulative: string;
  balance: string;
}

export interface SFRDetail extends SFRSummary {
  opening_cash: string;
  funds_received_this_period: string;
  notes: string;
  narrative_report: string | null;
  supporting_documents: string | null;
  lines: SFRLine[];
  totals: { budget: string; expended_this_period: string; cumulative: string; closing_cash: string };
}

export interface AwardSummary {
  id: string;
  sub_grant: { id: string; title: string; award_type: string; project: string | null };
  award_status: string;
  award_date: string | null;
  amount_usd: string | null;
  amount_ngn: string | null;
  implementation_start: string | null;
  implementation_end: string | null;
  coverage: string | null;
  coverage_states: string[];
}

export interface AwardDetail extends AwardSummary {
  coverage_description: string | null;
  special_conditions: string | null;
  expected_beneficiaries: number | null;
  payments: {
    id: string;
    tranche: number | null;
    description: string;
    amount_usd: string | null;
    amount_ngn: string | null;
    status: string;
    status_display: string;
    requested_on: string | null;
    paid_on: string | null;
    reference: string | null;
  }[];
  total_paid_ngn: string;
  payment_hold: string | null;
  sfrs: SFRSummary[];
  remaining_ngn: string | null;
  fund_requests: FundRequest[];
  can_request_funds: boolean;
}

export interface FundRequest {
  id: string;
  kind: "ADVANCE" | "ADDITIONAL";
  kind_display: string;
  amount_ngn: string;
  reason: string;
  cash_forecast: string | null;
  status: "SUBMITTED" | "PAYMENT_RAISED" | "MODIFICATION" | "DECLINED";
  status_display: string;
  response_note: string;
  requested_on: string;
  handled_on: string | null;
  payment_status: string | null;
  paid_on: string | null;
}

export interface PartnerDashboard {
  organisation: string;
  applications: number;
  applications_in_review: number;
  awards: number;
  active_awards: number;
  sfrs_to_complete: number;
  sfrs_queried: number;
  open_opportunities: number;
  recent_applications: ApplicationSummary[];
}

// ---------------------------------------------------------------- session
export const PartnerSession = {
  token: () => (typeof window === "undefined" ? null : localStorage.getItem(ACCESS)),
  refreshToken: () => (typeof window === "undefined" ? null : localStorage.getItem(REFRESH)),
  profile: (): PartnerProfile | null => {
    if (typeof window === "undefined") return null;
    try {
      return JSON.parse(localStorage.getItem(PROFILE) || "null");
    } catch {
      return null;
    }
  },
  save: (access: string, refresh: string | null, profile?: PartnerProfile) => {
    localStorage.setItem(ACCESS, access);
    if (refresh) localStorage.setItem(REFRESH, refresh);
    if (profile) localStorage.setItem(PROFILE, JSON.stringify(profile));
  },
  saveProfile: (profile: PartnerProfile) => localStorage.setItem(PROFILE, JSON.stringify(profile)),
  clear: () => {
    [ACCESS, REFRESH, PROFILE].forEach((k) => localStorage.removeItem(k));
  },
  isSignedIn: () => !!PartnerSession.token(),
};

// ---------------------------------------------------------------- http
/** No sign-in: the public advert and apply endpoints, and the portal's sign-in / password endpoints. */
export const publicHttp = axios.create({ baseURL, timeout: 120000 });

/** Signed-in partner requests. Refreshes the access token once on a 401, else sends the user to sign in. */
export const partnerHttp = axios.create({ baseURL, timeout: 120000 });

partnerHttp.interceptors.request.use((config) => {
  const t = PartnerSession.token();
  if (t) config.headers.Authorization = `Bearer ${t}`;
  if (config.data instanceof FormData) delete config.headers["Content-Type"];
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function refreshAccess(): Promise<string | null> {
  const r = PartnerSession.refreshToken();
  if (!r) return null;
  try {
    const res = await publicHttp.post("partner-portal/auth/token/refresh/", { refresh: r });
    const access = res.data?.access;
    if (access) PartnerSession.save(access, res.data?.refresh ?? null);
    return access ?? null;
  } catch {
    return null;
  }
}

partnerHttp.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as any;
    if (error.response?.status === 401 && original && !original._retried) {
      original._retried = true;
      refreshing = refreshing ?? refreshAccess().finally(() => (refreshing = null));
      const access = await refreshing;
      if (access) {
        original.headers.Authorization = `Bearer ${access}`;
        return partnerHttp(original);
      }
      PartnerSession.clear();
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/partner-portal/login")) {
        const next = encodeURIComponent(window.location.pathname);
        window.location.href = `/partner-portal/login?next=${next}`;
      }
    }
    return Promise.reject(error);
  }
);

/** The message to show for a failed request. */
export function errorMessage(e: unknown, fallback = "Something went wrong. Try again."): string {
  const data: any = (e as AxiosError)?.response?.data;
  if (data?.message && typeof data.message === "string") return data.message;
  if (data?.detail) return String(data.detail);
  if ((e as AxiosError)?.code === "ECONNABORTED") return "The request took too long. Check your connection and try again.";
  return fallback;
}

/** Field errors from a failed request ({field: [messages]}). */
export function fieldErrors(e: unknown): Record<string, string> {
  const errs: any = ((e as AxiosError)?.response?.data as any)?.errors || {};
  const out: Record<string, string> = {};
  Object.entries(errs).forEach(([k, v]) => (out[k] = Array.isArray(v) ? String(v[0]) : String(v)));
  return out;
}

const unwrap = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

// ---------------------------------------------------------------- public
export const usePublicAdvert = (id?: string) =>
  useQuery({
    queryKey: ["public-sub-grant", id],
    queryFn: () => unwrap<SubGrantAdvert>(publicHttp.get(`public/sub-grants/${id}/`)),
    enabled: !!id,
    retry: false,
  });

export const usePublicApply = (id: string) =>
  useMutation({
    mutationFn: (form: FormData) =>
      publicHttp.post(`public/sub-grants/${id}/apply/`, form).then((r) => r.data),
  });

// ---------------------------------------------------------------- auth
export const usePartnerLogin = () =>
  useMutation({
    mutationFn: (body: { email: string; password: string }) =>
      publicHttp.post("partner-portal/auth/login/", body).then((r) => r.data.data),
    onSuccess: (d: { access_token: string; refresh_token: string; profile: PartnerProfile }) =>
      PartnerSession.save(d.access_token, d.refresh_token, d.profile),
  });

export const useCheckPasswordLink = (uid: string | null, token: string | null) =>
  useQuery({
    queryKey: ["partner-password-link", uid, token],
    queryFn: () =>
      unwrap<{ email: string; organisation: string }>(
        publicHttp.get("partner-portal/auth/set-password/", { params: { uid, token } })
      ),
    enabled: !!uid && !!token,
    retry: false,
  });

export const useSetPassword = () =>
  useMutation({
    mutationFn: (body: { uid: string; token: string; password: string; password_confirm: string }) =>
      publicHttp.post("partner-portal/auth/set-password/", body).then((r) => r.data),
  });

export const useForgotPassword = () =>
  useMutation({
    mutationFn: (email: string) =>
      publicHttp.post("partner-portal/auth/forgot-password/", { email }).then((r) => r.data),
  });

export const useChangePassword = () =>
  useMutation({
    mutationFn: (body: { current_password: string; new_password: string }) =>
      partnerHttp.post("partner-portal/auth/password/change/", body).then((r) => r.data),
  });

// ---------------------------------------------------------------- portal
export const usePartnerMe = () =>
  useQuery({
    queryKey: ["partner", "me"],
    queryFn: () => unwrap<PartnerProfile>(partnerHttp.get("partner-portal/me/")),
  });

export const useUpdatePartnerMe = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<{ contact_name: string; contact_designation: string; partner: Record<string, string> }>) =>
      unwrap<PartnerProfile>(partnerHttp.patch("partner-portal/me/", body)),
    onSuccess: (p) => {
      PartnerSession.saveProfile(p);
      qc.invalidateQueries({ queryKey: ["partner", "me"] });
    },
  });
};

export const usePartnerDashboard = () =>
  useQuery({
    queryKey: ["partner", "dashboard"],
    queryFn: () => unwrap<PartnerDashboard>(partnerHttp.get("partner-portal/dashboard/")),
  });

export const usePartnerOpportunities = () =>
  useQuery({
    queryKey: ["partner", "opportunities"],
    queryFn: () => unwrap<SubGrantAdvert[]>(partnerHttp.get("partner-portal/opportunities/")),
  });

export const usePartnerOpportunity = (id?: string) =>
  useQuery({
    queryKey: ["partner", "opportunity", id],
    queryFn: () => unwrap<SubGrantAdvert>(partnerHttp.get(`partner-portal/opportunities/${id}/`)),
    enabled: !!id,
    retry: false,
  });

export const usePartnerApply = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (form: FormData) =>
      unwrap<ApplicationDetail>(partnerHttp.post(`partner-portal/opportunities/${id}/apply/`, form)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["partner"] }),
  });
};

export const usePartnerApplications = () =>
  useQuery({
    queryKey: ["partner", "applications"],
    queryFn: () => unwrap<ApplicationSummary[]>(partnerHttp.get("partner-portal/applications/")),
  });

export const usePartnerApplication = (id?: string) =>
  useQuery({
    queryKey: ["partner", "application", id],
    queryFn: () => unwrap<ApplicationDetail>(partnerHttp.get(`partner-portal/applications/${id}/`)),
    enabled: !!id,
    retry: false,
  });

export const useAddApplicationDocuments = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (form: FormData) =>
      unwrap<ApplicationDetail>(partnerHttp.post(`partner-portal/applications/${id}/documents/`, form)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["partner", "application", id] }),
  });
};

export const usePartnerAwards = () =>
  useQuery({
    queryKey: ["partner", "awards"],
    queryFn: () => unwrap<AwardSummary[]>(partnerHttp.get("partner-portal/awards/")),
  });

export const usePartnerAward = (id?: string) =>
  useQuery({
    queryKey: ["partner", "award", id],
    queryFn: () => unwrap<AwardDetail>(partnerHttp.get(`partner-portal/awards/${id}/`)),
    enabled: !!id,
    retry: false,
  });

export const usePartnerSFR = (id?: string) =>
  useQuery({
    queryKey: ["partner", "sfr", id],
    queryFn: () => unwrap<SFRDetail>(partnerHttp.get(`partner-portal/sfrs/${id}/`)),
    enabled: !!id,
    retry: false,
  });

export const useSaveSFR = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (form: FormData) => unwrap<SFRDetail>(partnerHttp.patch(`partner-portal/sfrs/${id}/`, form)),
    onSuccess: (d) => qc.setQueryData(["partner", "sfr", id], d),
  });
};

export const useSubmitSFR = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap<SFRDetail>(partnerHttp.post(`partner-portal/sfrs/${id}/submit/`)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["partner"] }),
  });
};

// ---------------------------------------------------------------- formatting
export function fmtDate(d?: string | null) {
  if (!d) return "—";
  const dt = new Date(d.length === 10 ? `${d}T00:00:00` : d);
  return isNaN(dt.getTime()) ? "—" : dt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function fmtMoney(v?: string | number | null, currency: "USD" | "NGN" = "NGN") {
  if (v === null || v === undefined || v === "") return "—";
  const n = Number(v);
  if (isNaN(n)) return "—";
  return (currency === "USD" ? "$" : "₦") + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const APPLICATION_TONE: Record<string, string> = {
  SUBMITTED: "bg-blue-50 text-blue-700 border-blue-200",
  SHORTLISTED: "bg-amber-50 text-amber-700 border-amber-200",
  UNDER_ASSESSMENT: "bg-purple-50 text-purple-700 border-purple-200",
  AWARDED: "bg-green-50 text-green-700 border-green-200",
  REJECTED: "bg-gray-100 text-gray-600 border-gray-200",
};

export const SFR_TONE: Record<string, string> = {
  DRAFT: "bg-amber-50 text-amber-700 border-amber-200",
  QUERIED: "bg-red-50 text-red-700 border-red-200",
  RECEIVED: "bg-blue-50 text-blue-700 border-blue-200",
  PROGRAMS_REVIEWED: "bg-blue-50 text-blue-700 border-blue-200",
  FINANCE_REVIEWED: "bg-blue-50 text-blue-700 border-blue-200",
  DOF_APPROVED: "bg-green-50 text-green-700 border-green-200",
  SIGNED: "bg-green-50 text-green-700 border-green-200",
};

export const useCreateFundRequest = (awardId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (form: FormData) => unwrap<FundRequest>(partnerHttp.post(`partner-portal/awards/${awardId}/fund-requests/`, form)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["partner"] }),
  });
};

export const FUND_REQUEST_TONE: Record<string, string> = {
  SUBMITTED: "bg-blue-50 text-blue-700 border-blue-200",
  PAYMENT_RAISED: "bg-green-50 text-green-700 border-green-200",
  MODIFICATION: "bg-amber-50 text-amber-700 border-amber-200",
  DECLINED: "bg-gray-100 text-gray-600 border-gray-200",
};

/** Partner wording for what AHNi pays back on an approved report. */
export function sfrPaymentLabel(p: SFRSummary["payment"]) {
  if (!p) return null;
  if (p.state === "paid") return `Paid back ${fmtMoney(p.amount_ngn)} on ${fmtDate(p.paid_on)}`;
  if (p.state === "requested") return `${fmtMoney(p.amount_ngn)} payment with AHNi Finance`;
  return `${fmtMoney(p.due_ngn)} approved, payment being arranged`;
}
