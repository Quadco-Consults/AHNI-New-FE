/** AHNI exit tracker and V2.0 exit clearance checklist (hr/separation-management/). */
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AxiosWithToken from '@/constants/api_management/MyHttpHelperWithToken';

const BASE = 'hr/separation-management';

export type StageKey = 'checklist_received' | 'dept' | 'it' | 'finance' | 'df' | 'hr' | 'tb_draft' | 'tb_finance' | 'md';

export interface Stage {
  key: StageKey;
  label: string;
  done: boolean;
  by: { id: string; name: string } | null;
  date: string | null;
}

export interface TrackerRow {
  id: string;
  staff_id: string;
  staff_name: string;
  position: string | null;
  location: string | null;
  join_date: string | null;
  exit_date: string | null;
  separation_type: string;
  timesheet_status: { label: string; ok: boolean | null };
  leave_balance: { label: string; days: number | null };
  stages: Record<StageKey, Stage>;
  payment_status: 'not_submitted' | 'submitted_to_finance' | 'paid' | 'payment_confirmed';
  payment_status_label: string;
  payment_date: string | null;
  payment_reference: string;
  next_step: string;
}

export interface ChecklistItem {
  id: string;
  category: 'DEPARTMENTAL' | 'IT' | 'FINANCE' | 'HR' | 'ENTITLEMENTS' | 'ASSETS' | 'FINAL' | string;
  item_type: 'task' | 'yes_no' | 'asset';
  title: string;
  is_mandatory: boolean;
  is_completed: boolean;
  response: '' | 'yes' | 'no';
  completed_at: string | null;
  completed_by: { id: string; name: string } | null;
  notes: string;
}

export interface ExitChecklistData extends TrackerRow {
  department: string | null;
  supervisor: { id: string; name: string } | null;
  project: string | null;
  separation_date: string | null;
  reason: string | null;
  remarks: string;
  items: ChecklistItem[];
  can_record: boolean;
  can_certify_dept: boolean;
}

/** Tracker columns, in AHNI's order. */
export const TRACKER_STAGES: { key: StageKey; header: string }[] = [
  { key: 'dept', header: 'DEPT. CLEARANCE' },
  { key: 'it', header: 'IT REVIEW' },
  { key: 'finance', header: 'HQ FINANCE CLEARANCE' },
  { key: 'df', header: 'DF APPROVAL' },
  { key: 'tb_draft', header: 'TB DRAFT-HR' },
  { key: 'tb_finance', header: 'TB FINANCE APPROVAL' },
  { key: 'md', header: 'HRM/MD APPROVAL' },
];

export const PAYMENT_LABEL: Record<TrackerRow['payment_status'], string> = {
  not_submitted: 'Not Submitted',
  submitted_to_finance: 'Submitted to Finance',
  paid: 'Paid',
  payment_confirmed: 'Payment Confirmed',
};

const unwrap = (body: any): any => {
  let d = body;
  while (d && !Array.isArray(d) && typeof d === 'object' && 'data' in d && !('id' in d) && !('results' in d)) d = d.data;
  return d;
};

export function exitError(e: any, fallback = 'Something went wrong') {
  const d = e?.response?.data;
  if (d?.message && d.message !== 'Validation error') return String(d.message);
  return d?.error || d?.detail || e?.message || fallback;
}

export const fmt = (d?: string | null) =>
  d ? new Date(d.length === 10 ? `${d}T00:00:00` : d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const useExitTracker = (f: { search?: string; pending?: string; payment_status?: string; page: number; size: number }) =>
  useQuery<{ results: TrackerRow[]; count: number }>({
    queryKey: ['exit-tracker', f],
    placeholderData: prev => prev,
    queryFn: async () => {
      const params: Record<string, any> = { page: f.page, size: f.size };
      if (f.search) params.search = f.search;
      if (f.pending && f.pending !== 'all') params.pending = f.pending;
      if (f.payment_status && f.payment_status !== 'all') params.payment_status = f.payment_status;
      const d = unwrap((await AxiosWithToken.get(`${BASE}/tracker/`, { params })).data);
      return Array.isArray(d) ? { results: d, count: d.length } : { results: d?.results ?? [], count: d?.pagination?.count ?? 0 };
    },
  });

/** Every row (for the Excel export). */
export async function fetchAllTrackerRows(): Promise<TrackerRow[]> {
  const d = unwrap((await AxiosWithToken.get(`${BASE}/tracker/`, { params: { size: 1000 } })).data);
  return Array.isArray(d) ? d : d?.results ?? [];
}

export const useExitChecklist = (id?: string) =>
  useQuery<ExitChecklistData>({
    queryKey: ['exit-checklist', id],
    enabled: !!id,
    queryFn: async () => unwrap((await AxiosWithToken.get(`${BASE}/${id}/exit-checklist/`)).data),
  });

export const useExitActions = (id: string) => {
  const qc = useQueryClient();
  const done = (data: any) => {
    const d = unwrap(data);
    if (d?.id) qc.setQueryData(['exit-checklist', id], d);
    qc.invalidateQueries({ queryKey: ['exit-tracker'] });
  };
  return {
    stage: useMutation({
      mutationFn: async (v: { stage: StageKey; undo?: boolean; date?: string }) =>
        (await AxiosWithToken.post(`${BASE}/${id}/stage/`, v)).data,
      onSuccess: done,
    }),
    item: useMutation({
      mutationFn: async (v: { item: string; completed?: boolean; response?: string; notes?: string; date?: string }) => {
        const { item, ...body } = v;
        return (await AxiosWithToken.post(`${BASE}/${id}/checklist-items/${item}/update/`, body)).data;
      },
      onSuccess: done,
    }),
    details: useMutation({
      mutationFn: async (v: { remarks?: string; payment_status?: string; payment_date?: string; payment_reference?: string }) =>
        (await AxiosWithToken.post(`${BASE}/${id}/tracker-details/`, v)).data,
      onSuccess: done,
    }),
    reset: useMutation({
      mutationFn: async () => (await AxiosWithToken.post(`${BASE}/${id}/reset-checklist/`)).data,
      onSuccess: done,
    }),
  };
};
