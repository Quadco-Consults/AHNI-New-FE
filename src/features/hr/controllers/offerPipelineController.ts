/** Selected candidate -> pre-boarding -> due diligence -> offer accepted (HR side). */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

const BASE = "/hr/jobs/applications";

export interface PipelineCandidate {
  id: string;
  applicant_name: string;
  applicant_email: string;
  position_applied: string;
  advertisement_id?: string | null;
  advertisement_title?: string;
  status: string;
  status_label: string;
  preboarding_sent_at?: string | null;
  preboarding_link?: string | null;
  preboarding_submitted_at?: string | null;
  preboarding_answers: { key: string; label: string; value: string }[];
  preboarding_filled_by_staff?: { name: string; at: string } | null;
  consents: Record<string, boolean>;
  documents: { id: string; category: string; category_label: string; label: string; url: string | null; uploaded_by_candidate: boolean; uploaded_at: string }[];
  due_diligence: {
    items: { key: string; label: string; status: string; note: string; by: string; at: string | null }[];
    complete: boolean;
    concerns: string[];
  };
  offer_accepted_date?: string | null;
  offer_notes?: string | null;
  declined_reason?: string | null;
  referees: { name?: string; title?: string; phone?: string; email?: string; position?: string; employer?: string }[];
  hr_contact?: { name?: string; title?: string; phone?: string; email?: string; position?: string; employer?: string } | null;
  phone?: string;
  onboarding?: OnboardingReview | null;
}

export interface OnboardingReview {
  onboarding_sent_at?: string | null;
  onboarding_link?: string | null;
  terms_accepted_at?: string | null;
  terms_version?: number | null;
  terms_title?: string | null;
  terms_conditions: string[];
  terms_document?: TermsVersion | null;
  terms_accepted_name?: string;
  terms_accepted_ip?: string | null;
  onboarding_data?: any;
  onboarding_submitted_at?: string | null;
  onboarding_return_note?: string | null;
  onboarding_approved_at?: string | null;
  suggested_job: { designation: string; grade: string; level: string; location: string; date_of_hire: string };
  staff?: { employee_id: string; serial_id_code: string; work_email: string | null; account_created: boolean; date_of_hire: string } | null;
}

/** API bodies come wrapped one or two levels deep; return the payload. */
const payload = (body: any): any => {
  let cur = body;
  for (let i = 0; i < 3 && cur && typeof cur === "object" && "data" in cur && !Array.isArray(cur); i++) {
    if (Array.isArray(cur.data) || (cur.data && typeof cur.data === "object" && "id" in cur.data)) return cur.data;
    cur = cur.data;
  }
  return cur;
};

export const apiErrorMessage = (error: any, fallback: string) => {
  const d = error?.response?.data;
  const inner = d?.data && typeof d.data === "object" ? d.data : d;
  if (typeof inner?.message === "string" && inner.message !== "error") return inner.message;
  if (Array.isArray(inner) && inner.length) return String(inner[0]);
  if (inner && typeof inner === "object") {
    const first = Object.values(inner).find((v) => typeof v === "string" || Array.isArray(v));
    if (first) return Array.isArray(first) ? String(first[0]) : String(first);
  }
  return fallback;
};

/** One advert's selected candidates, or every advert's when advertisementId is null. */
export const useOfferPipeline = (advertisementId: string | null) =>
  useQuery({
    queryKey: ["offer-pipeline", advertisementId ?? "all"],
    queryFn: async () => {
      const qs = advertisementId ? `?advertisement=${advertisementId}` : "";
      const body = (await AxiosWithToken.get(`${BASE}/offer-pipeline/${qs}`)).data;
      const list = payload(body);
      return (Array.isArray(list) ? list : []) as PipelineCandidate[];
    },
    enabled: advertisementId === null || !!advertisementId,
  });

const useInvalidate = () => {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["offer-pipeline"] });
    qc.invalidateQueries({ queryKey: ["job-applications"] });
  };
};

export const useSendPreboardingForm = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => (await AxiosWithToken.patch(`${BASE}/${id}/send-preboarding/`)).data,
    onSuccess: (body: any) => {
      invalidate();
      const msg = body?.data?.message || body?.message;
      toast.success(typeof msg === "string" && msg !== "Operation completed successfully." ? msg : "Pre-boarding form sent");
    },
    onError: (e: any) => toast.error(apiErrorMessage(e, "Couldn't send the pre-boarding form")),
  });
};

export const useSaveDueDiligence = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, items }: { id: string; items: Record<string, { status: string; note: string }> }) =>
      (await AxiosWithToken.patch(`${BASE}/${id}/due-diligence/`, { items })).data,
    onSuccess: () => {
      invalidate();
      toast.success("Checklist saved");
    },
    onError: (e: any) => toast.error(apiErrorMessage(e, "Couldn't save the checklist")),
  });
};

export const useRecordOfferAccepted = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, date, notes, file }: { id: string; date: string; notes: string; file?: File | null }) => {
      const fd = new FormData();
      fd.append("offer_accepted_date", date);
      fd.append("notes", notes);
      if (file) fd.append("file", file);
      return (await AxiosWithToken.post(`${BASE}/${id}/record-offer-accepted/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })).data;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Offer acceptance recorded");
    },
    onError: (e: any) => toast.error(apiErrorMessage(e, "Couldn't record the offer acceptance")),
  });
};

export const useDeclineCandidate = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) =>
      (await AxiosWithToken.post(`${BASE}/${id}/decline/`, { reason })).data,
    onSuccess: () => {
      invalidate();
      toast.success("Marked as declined");
    },
    onError: (e: any) => toast.error(apiErrorMessage(e, "Couldn't update the candidate")),
  });
};


// ---------------- part 2: terms, onboarding form, staff record, ERP account ----------------

const simplePost = (url: (id: string) => string, success: string, fail: string) => () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body?: any }) => (await AxiosWithToken.post(url(id), body ?? {})).data,
    onSuccess: (res: any) => {
      invalidate();
      const msg = res?.data?.message || res?.message;
      toast.success(typeof msg === "string" && !/^Operation completed/.test(msg) ? msg : success);
    },
    onError: (e: any) => toast.error(apiErrorMessage(e, fail)),
  });
};

export const useSendOnboarding = simplePost((id) => `${BASE}/${id}/send-onboarding/`, "Terms and onboarding form sent", "Couldn't send the onboarding form");
export const useReturnOnboarding = simplePost((id) => `${BASE}/${id}/return-onboarding/`, "Sent back for correction", "Couldn't send it back");
export const useApproveOnboarding = simplePost((id) => `${BASE}/${id}/approve-onboarding/`, "Staff record created", "Couldn't approve the onboarding");

/** Positions, departments, locations, grades, levels for the approval form. */
export const useConfigOptions = (path: string, enabled = true) =>
  useQuery({
    queryKey: ["config-options", path],
    queryFn: async () => {
      const body = (await AxiosWithToken.get(`/config/${path}/?size=500`)).data;
      let cur = body;
      for (let i = 0; i < 4 && cur && !Array.isArray(cur); i++) cur = Array.isArray(cur.results) ? cur.results : cur.data;
      return (Array.isArray(cur) ? cur : []) as { id: string; name: string }[];
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });

export interface TermsVersion {
  id: string;
  version: number;
  title: string;
  introduction: string;
  summary: string[];
  sections: { heading: string; text: string }[];
  acceptance_statement: string;
  conditions: string[];
  is_placeholder: boolean;
  created_datetime: string;
  accepted_count?: number;
}

export const useEmploymentTerms = () =>
  useQuery({
    queryKey: ["employment-terms"],
    queryFn: async () => {
      const body = (await AxiosWithToken.get(`/hr/jobs/employment-terms/`)).data;
      let cur = body;
      for (let i = 0; i < 4 && cur && !cur.current; i++) cur = cur.data;
      return cur as { current: TermsVersion; versions: TermsVersion[] };
    },
  });

export const usePublishTerms = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      title: string;
      introduction: string;
      summary: string[];
      sections: { heading: string; text: string }[];
      acceptance_statement: string;
    }) =>
      (await AxiosWithToken.post(`/hr/jobs/employment-terms/`, data)).data,
    onSuccess: (res: any) => {
      qc.invalidateQueries({ queryKey: ["employment-terms"] });
      toast.success(res?.data?.message || res?.message || "New version saved");
    },
    onError: (e: any) => toast.error(apiErrorMessage(e, "Couldn't save the terms")),
  });
};

export interface AwaitingAccount {
  employee_id: string;
  name: string;
  position: string;
  department: string;
  location: string;
  personal_email: string;
  phone: string;
  date_of_hire: string | null;
  needs_laptop: boolean;
  approved_at: string | null;
  advertisement: string | null;
}

export const useAwaitingAccounts = () =>
  useQuery({
    queryKey: ["new-staff-accounts"],
    queryFn: async () => {
      const body = (await AxiosWithToken.get(`/hr/jobs/new-staff-accounts/`)).data;
      let cur = body;
      for (let i = 0; i < 4 && cur && !Array.isArray(cur); i++) cur = cur.data;
      return (Array.isArray(cur) ? cur : []) as AwaitingAccount[];
    },
    retry: false,
  });

export const useCreateStaffAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ employeeId, workEmail }: { employeeId: string; workEmail: string }) =>
      (await AxiosWithToken.post(`/hr/jobs/new-staff-accounts/${employeeId}/create-account/`, { work_email: workEmail })).data,
    onSuccess: (res: any) => {
      qc.invalidateQueries({ queryKey: ["new-staff-accounts"] });
      qc.invalidateQueries({ queryKey: ["offer-pipeline"] });
      toast.success(res?.data?.message || res?.message || "Account created");
    },
    onError: (e: any) => toast.error(apiErrorMessage(e, "Couldn't create the account")),
  });
};
