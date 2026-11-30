/**
 * Real timesheets for Time Management (server: hr/time-sheet/time-sheet/).
 *
 * The screens were built on a browser-only demo store; this module gives them the
 * same Timesheet / TimeEntry shapes, backed by the server. Entries keep a copy of
 * the server row so older entries (work-plan activities) are saved back unchanged.
 */
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AxiosWithToken from '@/constants/api_management/MyHttpHelperWithToken';
import type { BlockedDate, TimeEntry, Timesheet, TimesheetStatus } from '../types';

const BASE = 'hr/time-sheet/time-sheet';

// ---------------------------------------------------------------- helpers
const unwrap = (body: any): any => {
  let d = body;
  while (d && !Array.isArray(d) && typeof d === 'object' && 'data' in d && !('id' in d) && !('results' in d)) d = d.data;
  return d;
};
const listOf = (body: any): any[] => {
  const d = unwrap(body);
  return Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : [];
};

/** Readable message from any error shape the API returns. */
export function apiError(e: any, fallback: string): string {
  const data = e?.response?.data;
  const found: string[] = [];
  const walk = (v: any) => {
    if (!v || found.length >= 3) return;
    if (typeof v === 'string') found.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (typeof v === 'object') {
      if (typeof v.detail === 'string') found.push(v.detail);
      else if (typeof v.message === 'string' && v.message !== 'Validation error') found.push(v.message);
      ['error', 'details', 'errors', 'entries', 'non_field_errors', 'data'].forEach(k => walk(v[k]));
    }
  };
  walk(data);
  return found.length ? Array.from(new Set(found)).join(' · ') : fallback;
}

const fullName = (p: any) =>
  [p?.legal_firstname ?? p?.first_name, p?.legal_lastname ?? p?.last_name].filter(Boolean).join(' ') || p?.email || '';

// ---------------------------------------------------------------- mapping
type ServerEntry = Record<string, any>;
export type RealEntry = TimeEntry & { _src?: ServerEntry };

function toEntry(e: ServerEntry, timesheetId: string): RealEntry {
  const isCustom = !!e.custom_activity && !e.timesheet_activity;
  return {
    id: String(e.id),
    timesheetId,
    date: e.date,
    projectId: e.project ? String(e.project) : '',
    projectName: e.project_name || e.project_detail?.title,
    activityType: isCustom ? 'custom' : 'project',
    activityId: e.timesheet_activity
      ? String(e.timesheet_activity)
      : isCustom
      ? `custom:${e.custom_activity}`
      : String(e.workplan_activity || e.activity_plan || ''),
    activityName: e.activity_name || e.custom_activity || '',
    customActivity: isCustom ? e.custom_activity : undefined,
    duration: Number(e.hours_worked || 0),
    comment: e.description || '',
    createdAt: e.created_datetime,
    updatedAt: e.updated_datetime,
    _src: e,
  };
}

export function toTimesheet(t: any): Timesheet {
  const status = (t.status || 'draft') as TimesheetStatus;
  const decidedBy = t.approved_by_detail?.name;
  return {
    id: String(t.id),
    employeeId: String(t.employee),
    employeeName: fullName(t.employee_detail),
    employeeEmail: t.employee_detail?.email,
    employeeJobTitle: t.employee_detail?.designation?.name,
    periodType: 'weekly',
    startDate: t.start_date,
    endDate: t.end_date,
    status,
    approverId: t.approver?.id,
    approverName: t.approver?.name,
    submittedAt: t.submitted_datetime || undefined,
    approvedAt: status === 'approved' ? t.approved_datetime : undefined,
    approvedBy: status === 'approved' ? decidedBy : undefined,
    rejectedAt: status === 'rejected' ? t.approved_datetime : undefined,
    rejectedBy: status === 'rejected' ? decidedBy : undefined,
    rejectionComment: t.rejection_reason || undefined,
    entries: (t.entries || []).map((e: ServerEntry) => toEntry(e, String(t.id))),
    totalHours: Number(t.total_hours || 0),
    blockedDates: (t.blocked_dates || []).map(
      (b: any): BlockedDate => ({ date: String(b.date).slice(0, 10), reason: b.reason, type: b.type })
    ),
    createdAt: t.created_datetime,
    updatedAt: t.updated_datetime,
  };
}

/** Entry in the shape the server saves. Unchanged older entries keep their work-plan activity. */
function toServerEntry(e: RealEntry) {
  const src = e._src;
  const base: Record<string, any> = {
    ...(src?.id && !String(e.id).startsWith('new-') ? { id: src.id } : {}),
    project: e.projectId,
    date: e.date,
    hours_worked: Number(e.duration || 0).toFixed(2),
    description: e.comment || '',
    activity_plan: null,
    workplan_activity: null,
    timesheet_activity: null,
    custom_activity: null,
  };
  if (e.activityType === 'custom') {
    base.custom_activity = (e.customActivity || '').trim();
  } else if (src && !src.timesheet_activity && (src.workplan_activity || src.activity_plan) &&
             e.activityId === String(src.workplan_activity || src.activity_plan)) {
    base.workplan_activity = src.workplan_activity || null;
    base.activity_plan = src.activity_plan || null;
  } else {
    base.timesheet_activity = e.activityId;
  }
  return base;
}

// ---------------------------------------------------------------- who am I
export interface Me {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  supervisor?: { id: string; name: string; position?: string } | null;
}

export const useMe = () =>
  useQuery<Me>({
    queryKey: ['tm-me'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const d = unwrap((await AxiosWithToken.get('users/profile/')).data);
      const s = d?.supervisor;
      return {
        id: String(d.id),
        name: fullName(d),
        email: d.email,
        isAdmin: !!(d.is_superuser || d.is_staff),
        supervisor: s?.id ? { id: String(s.id), name: fullName(s), position: s.position || undefined } : null,
      };
    },
  });

/** Staff who can approve timesheets (active AHNi staff and admins). */
export const useApproverOptions = () =>
  useQuery<{ id: string; name: string; position?: string }[]>({
    queryKey: ['tm-approvers'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const rows = listOf((await AxiosWithToken.get('users/', { params: { size: 1000 } })).data);
      return rows
        .filter((u: any) => u.is_active !== false && ['AHNI_STAFF', 'ADMIN'].includes(u.user_type))
        .map((u: any) => ({
          id: String(u.id),
          name: fullName(u),
          position: typeof u.position === 'object' ? u.position?.name : u.position || undefined,
        }))
        .sort((a: any, b: any) => a.name.localeCompare(b.name));
    },
  });

// ---------------------------------------------------------------- queries
export interface TimesheetFilters {
  employee?: string;
  status?: TimesheetStatus;
  start_date?: string;
  enabled?: boolean;
}

export const useTimesheetList = ({ enabled = true, ...filters }: TimesheetFilters = {}) =>
  useQuery<Timesheet[]>({
    queryKey: ['tm-timesheets', filters],
    enabled,
    queryFn: async () =>
      listOf((await AxiosWithToken.get(`${BASE}/`, { params: { size: 500, ...filters } })).data).map(toTimesheet),
  });

export const useTimesheetDetail = (id?: string) =>
  useQuery<Timesheet>({
    queryKey: ['tm-timesheet', id],
    enabled: !!id && id !== 'create',
    retry: (count, e: any) => e?.response?.status !== 404 && count < 2,
    queryFn: async () => toTimesheet(unwrap((await AxiosWithToken.get(`${BASE}/${id}/`)).data)),
  });

// ---------------------------------------------------------------- mutations
const useRefresh = () => {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['tm-timesheets'] });
    qc.invalidateQueries({ queryKey: ['tm-timesheet'] });
    qc.invalidateQueries({ queryKey: ['tm-activities'] });
    qc.invalidateQueries({ queryKey: ['tm-projects'] });
  };
};

/** Create (first Save) or update a timesheet with its entries. */
export const useSaveTimesheet = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (v: { id?: string; startDate: string; endDate: string; entries: RealEntry[] }) => {
      const body = { start_date: v.startDate, end_date: v.endDate, entries: v.entries.map(toServerEntry) };
      const res = v.id
        ? await AxiosWithToken.put(`${BASE}/${v.id}/`, body)
        : await AxiosWithToken.post(`${BASE}/`, body);
      const saved = unwrap(res.data);
      // Request serializer replies without names; reload the full record
      const full = unwrap((await AxiosWithToken.get(`${BASE}/${saved.id}/`)).data);
      return toTimesheet(full);
    },
    onSuccess: () => refresh(),
  });
};

export const useSubmitTimesheet = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (v: { id: string; approverId?: string }) =>
      AxiosWithToken.post(`${BASE}/${v.id}/submit/`, v.approverId ? { approver_id: v.approverId } : {}),
    onSuccess: () => refresh(),
  });
};

/** Approve one or more submitted timesheets; returns how many succeeded / failed. */
export const useApproveTimesheets = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.allSettled(ids.map(id => AxiosWithToken.post(`${BASE}/${id}/approve/`)));
      const failed = results.filter(r => r.status === 'rejected') as PromiseRejectedResult[];
      return { ok: ids.length - failed.length, failed: failed.map(f => apiError(f.reason, 'Could not approve')) };
    },
    onSuccess: () => refresh(),
  });
};

export const useRejectTimesheets = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (v: { ids: string[]; reason: string }) => {
      const results = await Promise.allSettled(
        v.ids.map(id => AxiosWithToken.post(`${BASE}/${id}/reject/`, { reason: v.reason }))
      );
      const failed = results.filter(r => r.status === 'rejected') as PromiseRejectedResult[];
      return { ok: v.ids.length - failed.length, failed: failed.map(f => apiError(f.reason, 'Could not reject')) };
    },
    onSuccess: () => refresh(),
  });
};

/** Weekends in a period (the server also blocks approved leave once the timesheet exists). */
export function weekendDates(start: string, end: string): BlockedDate[] {
  const out: BlockedDate[] = [];
  const d = new Date(`${start}T00:00:00`);
  const last = new Date(`${end}T00:00:00`);
  while (d <= last) {
    const day = d.getDay();
    if (day === 0 || day === 6) {
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      out.push({ date: iso, reason: 'Weekend', type: 'weekend' });
    }
    d.setDate(d.getDate() + 1);
  }
  return out;
}
