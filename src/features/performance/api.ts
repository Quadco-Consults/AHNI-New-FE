/**
 * Performance appraisals (introductory/probation, 360, promotion probation), as AHNi ran them in
 * OrangeHRM. Server: hr/performance/{appraisals,templates,kpis}/.
 */
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AxiosWithToken from '@/constants/api_management/MyHttpHelperWithToken';

const BASE = 'hr/performance';

// ---------------------------------------------------------------- types
export interface Person {
  id: string | null;
  name: string;
  email?: string;
  staff_id?: string | null;
  position?: string | null;
  department?: string | null;
  location?: string | null;
}

export interface Kpi {
  id: string;
  title: string;
  description: string;
  position: string | null;
  position_name: string | null;
  min_rating: number;
  max_rating: number;
  is_active: boolean;
}

export type AppraisalType = 'probation' | '360' | 'promotion';
export type SectionKind = 'competencies' | 'goals' | 'questions' | 'potential';
export type AnsweredBy = 'all' | 'not_self' | 'supervisor';
export type AppraisalStatus = 'inactive' | 'activated' | 'in_progress' | 'completed';
export type EvaluatorStatus = 'not_started' | 'in_progress' | 'completed';
export type EvaluatorType = 'supervisor' | 'peer' | 'self';

export interface PotentialOption {
  label: string;
  value: number;
}

export interface TemplateItem {
  id?: string;
  group: string;
  title: string;
  weight: number | string;
  options: PotentialOption[];
}

export interface TemplateSection {
  id?: string;
  title: string;
  kind: SectionKind;
  weight: number | string;
  answered_by: AnsweredBy;
  include_job_kpis: boolean;
  items: TemplateItem[];
}

export interface Template {
  id: string;
  name: string;
  appraisal_type: AppraisalType;
  appraisal_type_label: string;
  heading: string;
  subtitle: string;
  period_months: number;
  self_weight: number | string;
  supervisor_weight: number | string;
  peer_weight: number | string;
  is_active: boolean;
  in_use: boolean;
  sections: TemplateSection[];
}

export interface Evaluator {
  id: string;
  code: string;
  type: EvaluatorType;
  type_label: string;
  person: Person;
  status: EvaluatorStatus;
  status_label: string;
  overall_rating: number | null;
  completed_at: string | null;
  is_me: boolean;
  visible: boolean;
  entered_by: string | null;
}

export interface Line {
  id: string;
  group: string;
  title: string;
  weight: number;
  min_rating: number;
  max_rating: number;
  options: PotentialOption[];
  answered_by: AnsweredBy;
  responses: Record<string, { rating: number | null; comment: string }>;
}

export interface Section {
  title: string;
  kind: SectionKind;
  weight: number;
  answered_by: AnsweredBy;
  scores: Record<string, number | null>;
  lines: Line[];
}

export interface Appraisal {
  id: string;
  employee: Person;
  template: { id: string; name: string; heading: string; subtitle: string };
  appraisal_type: AppraisalType;
  appraisal_type_label: string;
  cycle_name: string;
  description: string;
  job_title: string | null;
  department: string | null;
  location: string | null;
  period_start: string;
  period_end: string;
  due_date: string;
  status: AppraisalStatus;
  status_label: string;
  weights: { self: number; supervisor: number; peer: number };
  calculated_rating: number | null;
  final_rating: number | null;
  final_comment: string;
  activated_at: string | null;
  completed_at: string | null;
  created_datetime: string;
  evaluators: Evaluator[];
  my_evaluator_id: string | null;
  my_status: EvaluatorStatus | null;
  my_role: 'hr' | 'employee' | EvaluatorType | 'viewer';
  can: {
    edit: boolean;
    activate: boolean;
    delete: boolean;
    evaluate: boolean;
    finalize: boolean;
    reopen_evaluator: boolean;
    enter_on_behalf: boolean;
    email: boolean;
  };
  sections?: Section[];
}

export interface Summary {
  total: number;
  by_status: Record<AppraisalStatus, number>;
  by_type: Record<AppraisalType, number>;
  my_pending_self: number;
  my_pending_evaluations: number;
  overdue: number;
  templates: number;
  kpis: number;
  is_hr: boolean;
}

// ---------------------------------------------------------------- helpers
const unwrap = (body: any): any => {
  let d = body;
  while (d && !Array.isArray(d) && typeof d === 'object' && 'data' in d && !('id' in d) && !('results' in d)) d = d.data;
  return d;
};
const page = (body: any): { results: any[]; count: number } => {
  const d = unwrap(body);
  if (Array.isArray(d)) return { results: d, count: d.length };
  return { results: d?.results ?? [], count: d?.pagination?.count ?? d?.count ?? (d?.results?.length || 0) };
};

export function perfError(e: any, fallback = 'Something went wrong'): string {
  const d = e?.response?.data;
  if (!d) return e?.message || fallback;
  if (typeof d === 'string') return fallback;
  if (d.message && d.message !== 'Validation error') return String(d.message);
  if (d.error) return String(d.error);
  if (d.detail) return String(d.detail);
  return fallback;
}

export const TYPE_LABEL: Record<AppraisalType, string> = {
  probation: 'Introductory (probation)',
  '360': '360 appraisal',
  promotion: 'Promotion probation',
};
export const STATUS_STYLE: Record<AppraisalStatus, string> = {
  inactive: 'bg-gray-100 text-gray-600',
  activated: 'bg-blue-50 text-blue-500',
  in_progress: 'bg-yellow-50 text-yellow-600',
  completed: 'bg-green-50 text-green-500',
};
export const PART_STYLE: Record<EvaluatorStatus, string> = {
  not_started: 'bg-gray-100 text-gray-600',
  in_progress: 'bg-yellow-50 text-yellow-600',
  completed: 'bg-green-50 text-green-500',
};
export const KIND_LABEL: Record<SectionKind, string> = {
  competencies: 'Competencies (rated)',
  goals: "Goals (employee's goals, rated)",
  questions: 'Questions (written answer)',
  potential: 'Potential assessment (choice)',
};
export const ANSWERED_LABEL: Record<AnsweredBy, string> = {
  all: 'All evaluators',
  not_self: 'All except self',
  supervisor: 'Supervisor only',
};

/** Does an evaluator of this type answer this section/line? */
export const answers = (by: AnsweredBy, type: EvaluatorType) =>
  by === 'all' || (by === 'not_self' ? type !== 'self' : type === 'supervisor');

export const fmtDate = (d?: string | null) =>
  d
    ? new Date(d.length === 10 ? `${d}T00:00:00` : d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';
export const periodLabel = (a: Pick<Appraisal, 'period_start' | 'period_end'>) =>
  `${fmtDate(a.period_start)} – ${fmtDate(a.period_end)}`;
export const fmtRating = (v: number | null | undefined) => (v == null ? '—' : Number(v).toFixed(2));

// ---------------------------------------------------------------- queries
export const usePerformanceSummary = () =>
  useQuery<Summary>({
    queryKey: ['perf-summary'],
    queryFn: async () => unwrap((await AxiosWithToken.get(`${BASE}/appraisals/summary/`)).data),
  });

export interface AppraisalFilters {
  scope?: 'mine' | 'evaluate' | 'all';
  status?: string;
  appraisal_type?: string;
  search?: string;
  page?: number;
  size?: number;
}

export const useAppraisals = (f: AppraisalFilters) =>
  useQuery<{ results: Appraisal[]; count: number }>({
    queryKey: ['perf-appraisals', f],
    placeholderData: prev => prev,
    queryFn: async () => {
      const params: Record<string, any> = { page: f.page ?? 1, size: f.size ?? 10 };
      if (f.scope && f.scope !== 'all') params.scope = f.scope;
      if (f.status && f.status !== 'all') params.status = f.status;
      if (f.appraisal_type && f.appraisal_type !== 'all') params.appraisal_type = f.appraisal_type;
      if (f.search) params.search = f.search;
      return page((await AxiosWithToken.get(`${BASE}/appraisals/`, { params })).data);
    },
  });

export const useAppraisal = (id?: string) =>
  useQuery<Appraisal>({
    queryKey: ['perf-appraisal', id],
    enabled: !!id,
    queryFn: async () => unwrap((await AxiosWithToken.get(`${BASE}/appraisals/${id}/`)).data),
  });

export const useTemplates = () =>
  useQuery<Template[]>({
    queryKey: ['perf-templates'],
    queryFn: async () => {
      const d = unwrap((await AxiosWithToken.get(`${BASE}/templates/`)).data);
      return Array.isArray(d) ? d : d?.results ?? [];
    },
  });

export const useKpis = (params: { search?: string; position?: string } = {}) =>
  useQuery<Kpi[]>({
    queryKey: ['perf-kpis', params],
    queryFn: async () => page((await AxiosWithToken.get(`${BASE}/kpis/`, { params: { size: 1000, ...params } })).data).results,
  });

export interface StaffOption {
  id: string;
  name: string;
  position?: string;
}

/** Active AHNi staff, for the employee / evaluator pickers. */
export const useStaffOptions = () =>
  useQuery<StaffOption[]>({
    queryKey: ['perf-staff'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const rows = page((await AxiosWithToken.get('users/', { params: { size: 1000 } })).data).results;
      const name = (u: any) => [u.first_name, u.last_name].filter(Boolean).join(' ') || u.email;
      return rows
        .filter((u: any) => u.is_active !== false && ['AHNI_STAFF', 'ADMIN'].includes(u.user_type))
        .map((u: any) => ({ id: String(u.id), name: name(u), position: typeof u.position === 'object' ? u.position?.name : undefined }))
        .sort((a: StaffOption, b: StaffOption) => a.name.localeCompare(b.name));
    },
  });

export const usePositions = () =>
  useQuery<{ id: string; name: string }[]>({
    queryKey: ['perf-positions'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () =>
      page((await AxiosWithToken.get('config/positions/', { params: { size: 1000 } })).data)
        .results.map((p: any) => ({ id: String(p.id), name: p.name }))
        .sort((a: any, b: any) => a.name.localeCompare(b.name)),
  });

// ---------------------------------------------------------------- mutations
const useRefresh = () => {
  const qc = useQueryClient();
  return () => ['perf-appraisals', 'perf-appraisal', 'perf-summary', 'perf-kpis', 'perf-templates'].forEach(k =>
    qc.invalidateQueries({ queryKey: [k] })
  );
};

export const useSaveKpi = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (k: Partial<Kpi> & { id?: string }) => {
      const body = {
        title: k.title,
        description: k.description ?? '',
        position: k.position || null,
        min_rating: k.min_rating,
        max_rating: k.max_rating,
        is_active: k.is_active ?? true,
      };
      const res = k.id ? await AxiosWithToken.put(`${BASE}/kpis/${k.id}/`, body) : await AxiosWithToken.post(`${BASE}/kpis/`, body);
      return unwrap(res.data) as Kpi;
    },
    onSuccess: refresh,
  });
};

export const useDeleteKpi = () => {
  const refresh = useRefresh();
  return useMutation({ mutationFn: async (id: string) => AxiosWithToken.delete(`${BASE}/kpis/${id}/`), onSuccess: refresh });
};

export const useSaveTemplate = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (t: Partial<Template> & { id?: string }) => {
      const { id, in_use, appraisal_type_label, ...body } = t as any;
      const res = id ? await AxiosWithToken.put(`${BASE}/templates/${id}/`, body) : await AxiosWithToken.post(`${BASE}/templates/`, body);
      return unwrap(res.data) as Template;
    },
    onSuccess: refresh,
  });
};

export const useDeleteTemplate = () => {
  const refresh = useRefresh();
  return useMutation({ mutationFn: async (id: string) => AxiosWithToken.delete(`${BASE}/templates/${id}/`), onSuccess: refresh });
};

export interface AppraisalInput {
  id?: string;
  employee: string;
  template: string;
  cycle_name?: string;
  description?: string;
  period_start: string;
  period_end: string;
  due_date: string;
  supervisor?: string;
  peers?: string[];
  activate?: boolean;
}

export const useSaveAppraisal = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async ({ id, ...body }: AppraisalInput) => {
      const res = id ? await AxiosWithToken.put(`${BASE}/appraisals/${id}/`, body) : await AxiosWithToken.post(`${BASE}/appraisals/`, body);
      const saved = unwrap(res.data) as Appraisal;
      if (id && body.activate) return unwrap((await AxiosWithToken.post(`${BASE}/appraisals/${id}/activate/`)).data) as Appraisal;
      return saved;
    },
    onSuccess: refresh,
    onError: refresh,
  });
};

export const useAppraisalAction = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (v: { id: string; action: 'activate' | 'evaluate' | 'finalize' | 'reopen-evaluator' | 'send-email' | 'delete'; body?: any }) => {
      if (v.action === 'delete') return AxiosWithToken.delete(`${BASE}/appraisals/${v.id}/`);
      return unwrap((await AxiosWithToken.post(`${BASE}/appraisals/${v.id}/${v.action}/`, v.body ?? {})).data);
    },
    onSuccess: refresh,
  });
};
