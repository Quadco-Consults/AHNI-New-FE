/** HR → Selection: candidates across all adverts waiting for a hiring decision. */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

const BASE = "/hr/jobs/applications";

export interface SelectionCandidate {
  id: string;
  name: string;
  email: string;
  advertisement_id: string | null;
  advertisement_title: string;
  job_type: string;
  assessment: string;
  uses_test: boolean;
  uses_interview: boolean;
  status: string;
  status_label: string;
  /** Interview scored, but the status still shows an earlier step (fixed on Select). */
  interview_status_behind?: boolean;
  test_score: number | null;
  interview_score: number | null;
  interview_recommendation: string;
  final_score: number | null;
  final_recommendation: string;
}

export interface SelectionRating {
  category: string;
  rating: number;
  rating_label: string;
  comment: string;
}

export interface SelectionDetail extends SelectionCandidate {
  phone: string;
  applicant_type: string;
  position_applied: string;
  applied_at: string | null;
  documents: { label: string; url: string }[];
  awaiting_decision: boolean;
  test: {
    title: string;
    status: string;
    status_label: string;
    submitted_at: string | null;
    score: number | null;
    passing_score: number | null;
    passed: boolean | null;
    graded_at: string | null;
    feedback: string;
  } | null;
  interview: {
    type: string;
    date: string | null;
    score: number | null;
    submitted_count: number;
    interviewer_count: number;
    recommendation: string;
    interviewers: {
      name: string;
      submitted: boolean;
      submitted_at: string | null;
      score: number | null;
      preferred: boolean;
      recommendation: string;
      /** the assessment sheet's checklist */
      recommendation_choice?: string;
      follow_up_with?: string;
      refer_to_position?: string;
      ratings: SelectionRating[];
    }[];
  } | null;
  final: {
    test_score: number | null;
    test_weight: number | null;
    interview_score: number | null;
    interview_weight: number | null;
    final_score: number | null;
    recommendation: string;
    recommendation_notes: string;
    calculated_by: string;
    calculated_at: string | null;
  } | null;
}

export const useSelectionDetail = (id: string | null) =>
  useQuery<SelectionDetail>({
    queryKey: ["hr-selection-detail", id],
    enabled: !!id,
    queryFn: async () => {
      const res = await AxiosWithToken.get(`${BASE}/${id}/selection-detail/`);
      return (res.data?.id ? res.data : res.data?.data) as SelectionDetail;
    },
  });

export interface SelectionPage {
  count: number;
  page: number;
  size: number;
  selected_count: number;
  results: SelectionCandidate[];
}

const errorText = (e: any, fallback: string) =>
  e?.response?.data?.message ||
  (Array.isArray(e?.response?.data) ? e.response.data[0] : null) ||
  e?.response?.data?.detail ||
  fallback;

export const useSelectionCandidates = (params: { page: number; size: number; search: string; advertisement: string }) =>
  useQuery<SelectionPage>({
    queryKey: ["hr-selection", params],
    queryFn: async () => {
      const res = await AxiosWithToken.get(`${BASE}/selection/`, {
        params: {
          page: params.page,
          size: params.size,
          ...(params.search && { search: params.search }),
          ...(params.advertisement && { advertisement: params.advertisement }),
        },
      });
      // APIResponseViewSetMixin may wrap the payload in { data: ... }
      return (res.data?.results ? res.data : res.data?.data) as SelectionPage;
    },
    placeholderData: keepPreviousData,
  });

const useRefreshSelection = () => {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["hr-selection"] });
    qc.invalidateQueries({ queryKey: ["hr-selection-detail"] });
    qc.invalidateQueries({ queryKey: ["job-application"] });
    qc.invalidateQueries({ queryKey: ["offer-pipeline"] });
    qc.invalidateQueries({ queryKey: ["job-applications"] });
    qc.invalidateQueries({ queryKey: ["job-advertisements"] });
  };
};

export const useSelectCandidate = () => {
  const refresh = useRefreshSelection();
  return useMutation({
    mutationFn: async (c: SelectionCandidate) => {
      await AxiosWithToken.patch(`${BASE}/${c.id}/accept/`, {});
      return c;
    },
    onSuccess: (c) => {
      toast.success(`${c.name} selected. Continue on Pre-boarding & Onboarding.`);
      refresh();
    },
    onError: (e) => toast.error(errorText(e, "The candidate couldn't be selected.")),
  });
};

export const useNotSelectCandidate = () => {
  const refresh = useRefreshSelection();
  return useMutation({
    mutationFn: async ({ candidate, reason }: { candidate: SelectionCandidate; reason: string }) => {
      const res = await AxiosWithToken.post(`${BASE}/bulk-reject/`, {
        application_ids: [candidate.id],
        rejection_reason: reason,
      });
      const body = res.data?.data ?? res.data;
      if (body?.failed_count) throw new Error(body.failed?.[0]?.error || "The candidate couldn't be updated.");
      return candidate;
    },
    onSuccess: (c) => {
      toast.success(`${c.name} marked as not selected.`);
      refresh();
    },
    onError: (e: any) => toast.error(e?.message && !e?.response ? e.message : errorText(e, "The candidate couldn't be updated.")),
  });
};
