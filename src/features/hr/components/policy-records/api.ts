/**
 * HR records from the AHNi Shared Services Manual v1.8, section 5:
 *   hr/personnel-actions/      Personnel Action Reports (5.3.2)
 *   hr/salary-withholdings/    Salary withholding recovered through payroll (5.3.6)
 *   hr/probation-assessments/  Probation outcomes (5.6.1.1); due/ lists assessments due
 *   hr/acting-appointments/    Acting appointments (5.6.5)
 *   hr/staff-transfers/        Transfers (5.6.4)
 * HR records them; the Managing Director decides where the manual says so.
 */
'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import AxiosWithToken from '@/constants/api_management/MyHttpHelperWithToken';

// ---------------------------------------------------------------------------
// Types (match modules/hr/serializers/policy_records.py)
// ---------------------------------------------------------------------------
export interface PersonRef {
  id: string;
  name: string;
}
export interface EmployeeRef extends PersonRef {
  serial_id_code?: string | null;
}

export interface ParChange {
  field: string;
  label?: string;
  old: string;
  new: string;
}

export interface PersonnelActionReport {
  id: string;
  par_number: string | null;
  employee: string | null;
  employee_name: string;
  employee_detail: EmployeeRef | null;
  action_type: string;
  action_type_display: string;
  changes: ParChange[];
  effective_date: string | null;
  source_model: string;
  source_id: string;
  summary: string;
  approval_status: 'pending' | 'approved' | 'rejected';
  approval_status_display: string;
  approved_by: string | null;
  approved_by_detail: PersonRef | null;
  approved_at: string | null;
  approval_comment: string;
  created_by_detail: PersonRef | null;
  created_datetime: string;
}

export interface SalaryWithholding {
  id: string;
  employee: string;
  employee_detail: EmployeeRef | null;
  reason: string;
  reason_display: string;
  description: string;
  amount: string;
  monthly_amount: string | null;
  amount_recovered: string;
  remaining: string;
  start_month: string;
  status: 'active' | 'completed' | 'cancelled';
  source_reference: string;
  created_datetime: string;
}

export interface ProbationAssessment {
  id: string;
  employee: string;
  employee_detail: EmployeeRef | null;
  probation_end_date: string;
  due_date: string;
  outcome: 'pass' | 'extend' | 'terminate';
  outcome_display: string;
  extension_days: number | null;
  comments: string;
  assessed_by: string | null;
  assessed_by_detail: PersonRef | null;
  assessed_on: string;
  is_late: boolean;
  status: 'pending_md' | 'approved' | 'rejected';
  status_display: string;
  md_decision_by: string | null;
  md_decision_at: string | null;
  md_comment: string;
  created_datetime: string;
}

export interface ProbationDue {
  employee: PersonRef;
  date_of_hire: string | null;
  probation_end_date: string | null;
  probation_status: string;
  assessment_due_date: string | null;
  overdue: boolean;
  pending_md: boolean;
}

export interface ActingAppointment {
  id: string;
  employee: string;
  employee_detail: EmployeeRef | null;
  position: string | null;
  position_title: string;
  substantive_holder: string | null;
  substantive_holder_detail: EmployeeRef | null;
  reason: 'absence' | 'vacancy';
  absence_start: string | null;
  absence_end: string | null;
  start_date: string;
  end_date: string;
  renewal_count: number;
  base_salary: string;
  allowance_percent: string;
  allowance_start_date: string | null;
  monthly_allowance: string | null;
  status: 'pending_md' | 'active' | 'ceased' | 'rejected';
  status_display: string;
  md_decision_by: string | null;
  md_decision_at: string | null;
  md_comment: string;
  cessation_reason: string;
  ceased_on: string | null;
  notes: string;
  created_datetime: string;
}

export interface StaffTransfer {
  id: string;
  employee: string;
  employee_detail: EmployeeRef | null;
  to_designation: string | null;
  to_department: string | null;
  to_location: string | null;
  to_project: string | null;
  previous: Record<string, PersonRef | null>;
  effective_date: string;
  reason: string;
  salary_change: boolean;
  status: 'pending_md' | 'approved' | 'rejected';
  status_display: string;
  md_decision_by: string | null;
  md_decision_at: string | null;
  md_comment: string;
  created_datetime: string;
}

export interface Option {
  id: string;
  name: string;
}

// ---------------------------------------------------------------------------
// Choices (model choices in migration 0051)
// ---------------------------------------------------------------------------
export const WITHHOLDING_REASONS: [string, string][] = [
  ['unretired_advance', 'Advance not retired / reimbursed (e.g. travel)'],
  ['payment_on_behalf', "Payment made on the employee's behalf (e.g. phone over limit)"],
  ['misuse_of_funds', 'Repayment for misuse of funds'],
  ['handover', 'Handover requirements not met on exit'],
  ['lost_equipment', 'AHNi equipment or material lost / damaged'],
  ['unallowable_benefit', 'Benefit no longer allowable after termination'],
  ['timesheet', 'Timesheets not completed / submitted'],
  ['other', 'Other'],
];

export const PROBATION_OUTCOMES: [ProbationAssessment['outcome'], string][] = [
  ['pass', 'Successful completion of probation'],
  ['extend', 'Extend probation'],
  ['terminate', 'Terminate employment'],
];

export const PROBATION_STATUS_LABELS: Record<string, string> = {
  on_probation: 'On probation',
  extended: 'Probation extended',
  confirmed: 'Confirmed',
  terminated: 'Not confirmed (terminated)',
};

export const ACTING_CESSATION_REASONS: [string, string][] = [
  ['incumbent_resumed', 'Position holder resumed duty'],
  ['confirmed', 'Acting employee confirmed in the position'],
  ['recruited', 'Vacant position filled by recruitment'],
  ['terminated', 'Acting appointment terminated'],
  ['expired', 'Acting period ended'],
];

/** Policy numbers (modules/hr/policy.py) used in helper text. */
export const POLICY = {
  PROBATION_ASSESSMENT_DUE_DAYS: 14,
  PROBATION_EXTENSION_MIN_DAYS: 30,
  PROBATION_EXTENSION_MAX_DAYS: 60,
  ACTING_MIN_ABSENCE_WEEKS: 4,
  ACTING_ALLOWANCE_FROM_DAY: 61,
  ACTING_ALLOWANCE_MAX_PERCENT: 10,
  ACTING_INITIAL_MONTHS: 3,
  ACTING_RENEWAL_MONTHS: 3,
  ACTING_MAX_RENEWALS: 1,
};

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------
const unwrap = (body: any): any => {
  let d = body;
  while (d && !Array.isArray(d) && typeof d === 'object' && 'data' in d && !('id' in d) && !('results' in d)) d = d.data;
  return d;
};
export const listOf = (body: any): any[] => {
  const d = unwrap(body);
  return Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : [];
};

/** Plain sentences from an API error ({message}, {detail}, {errors}, field errors). */
export function apiError(e: any, fallback: string): string {
  const data = e?.response?.data;
  const found: string[] = [];
  const walk = (v: any) => {
    if (v == null || found.length >= 4) return;
    if (typeof v === 'string') return void found.push(v);
    if (Array.isArray(v)) return v.forEach(walk);
    if (typeof v === 'object') {
      if (typeof v.message === 'string' && !/^(Validation error|Successfully)/i.test(v.message)) {
        found.push(v.message);
        return;
      }
      if (typeof v.detail === 'string') return void found.push(v.detail);
      if (typeof v.error === 'string') return void found.push(v.error);
      Object.entries(v).forEach(([k, val]) => {
        if (['status', 'error_code', 'data', 'message'].includes(k)) return;
        walk(val);
      });
      if (!found.length && v.data) walk(v.data);
    }
  };
  walk(data);
  if (!found.length && e?.message && !e?.response) found.push('The server could not be reached. Check your connection and try again.');
  return found.length ? Array.from(new Set(found)).join(' ') : fallback;
}

const get = async (url: string, params: Record<string, any> = {}) => (await AxiosWithToken.get(url, { params })).data;

// ---------------------------------------------------------------------------
// Who is signed in (HR / Managing Director decide different things)
// ---------------------------------------------------------------------------
export interface Me {
  userId: string;
  name: string;
  isHr: boolean;
  isMd: boolean;
  isSuperuser: boolean;
}

const MD_TITLES = ['managing director'];

export function useMe() {
  return useQuery<Me>({
    queryKey: ['hr-records', 'me'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const p = unwrap(await get('users/profile/')) || {};
      const position = String(p.position?.name ?? (typeof p.position === 'string' ? p.position : '') ?? '').trim().toLowerCase();
      const perms: string[] = (p.permissions || []).flatMap((m: any) =>
        (m?.permissions || []).map((x: any) => `${m.module}.${x.codename}`)
      );
      const isSuperuser = !!p.is_superuser;
      return {
        userId: String(p.id ?? ''),
        name: [p.first_name, p.last_name].filter(Boolean).join(' ') || p.email || '',
        isSuperuser,
        // modules/hr/utils/approvers.py: is_hr = staff, superuser, hr.approve_leave_request or the HR department
        // (no one held that permission, so HR's own staff could not act on staff records)
        isHr: !!(p.is_staff || isSuperuser || perms.includes('hr.approve_leave_request')
          || ['human resources', 'human resource', 'hr'].includes(
            String(p.department?.name ?? (typeof p.department === 'string' ? p.department : '') ?? '').trim().toLowerCase())),
        // is_md = superuser or position "Managing Director"
        // the server's is_md also counts the "Managing Director" group (the MD's position is "MD, Chief of Party
        // ACE-1 Project", so the MD was told only the MD could approve)
        isMd: isSuperuser || MD_TITLES.includes(position) || !!p.is_managing_director
          || (p.roles || []).some((r: any) => String(r?.name ?? r).toLowerCase() === 'managing director'),
      };
    },
  });
}

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------
export const KEYS = {
  pars: ['hr-records', 'pars'],
  withholdings: ['hr-records', 'withholdings'],
  probation: ['hr-records', 'probation'],
  probationDue: ['hr-records', 'probation-due'],
  acting: ['hr-records', 'acting'],
  transfers: ['hr-records', 'transfers'],
};

function useList<T>(key: readonly unknown[], url: string, params: Record<string, any> = {}) {
  return useQuery<T[]>({
    queryKey: [...key, params],
    queryFn: async () => listOf(await get(url, { size: 500, ...params })) as T[],
  });
}

export const usePersonnelActions = (params: Record<string, any> = {}) =>
  useList<PersonnelActionReport>(KEYS.pars, 'hr/personnel-actions/', params);
export function usePersonnelAction(id?: string) {
  return useQuery<PersonnelActionReport>({
    queryKey: [...KEYS.pars, 'one', id],
    enabled: !!id,
    queryFn: async () => unwrap(await get(`hr/personnel-actions/${id}/`)),
  });
}
export const useWithholdings = (params: Record<string, any> = {}) =>
  useList<SalaryWithholding>(KEYS.withholdings, 'hr/salary-withholdings/', params);
export const useProbationAssessments = (params: Record<string, any> = {}) =>
  useList<ProbationAssessment>(KEYS.probation, 'hr/probation-assessments/', params);
export function useProbationDue(withinDays: number, enabled: boolean) {
  return useQuery<ProbationDue[]>({
    queryKey: [...KEYS.probationDue, withinDays],
    enabled,
    queryFn: async () => listOf(await get('hr/probation-assessments/due/', { within_days: withinDays })) as ProbationDue[],
  });
}
export const useActingAppointments = (params: Record<string, any> = {}) =>
  useList<ActingAppointment>(KEYS.acting, 'hr/acting-appointments/', params);
export const useStaffTransfers = (params: Record<string, any> = {}) =>
  useList<StaffTransfer>(KEYS.transfers, 'hr/staff-transfers/', params);

/** Lookup lists for the forms. */
function useOptions(key: string, url: string, label: (x: any) => string, enabled = true) {
  return useQuery<Option[]>({
    queryKey: ['hr-records', 'options', key],
    staleTime: 10 * 60 * 1000,
    enabled,
    queryFn: async () =>
      listOf(await get(url, { size: 1000 }))
        .map((x: any) => ({ id: String(x.id), name: label(x) }))
        .sort((a: Option, b: Option) => a.name.localeCompare(b.name)),
  });
}
const employeeLabel = (e: any) => {
  const name = [e.legal_firstname, e.legal_middlename, e.legal_lastname].filter(Boolean).join(' ') || e.email || 'Unnamed';
  const code = e.user?.staff_id || e.serial_id_code;
  return code ? `${name} (${code})` : name;
};
export const useEmployeeOptions = (enabled = true) => useOptions('employees', 'hr/employees/', employeeLabel, enabled);
export const usePositionOptions = (enabled = true) => useOptions('positions', 'config/positions/', x => x.name, enabled);
export const useDepartmentOptions = (enabled = true) => useOptions('departments', 'config/departments/', x => x.name, enabled);
export const useLocationOptions = (enabled = true) => useOptions('locations', 'config/locations/', x => x.name, enabled);
export const useProjectOptions = (enabled = true) => useOptions('projects', 'projects/', x => x.title || x.name, enabled);

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
export function useRecordsRefresh() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['hr-records'] });
}

/** POST and return the record; throws a plain-sentence Error on failure. */
export async function post<T = any>(url: string, body: Record<string, any>, fallback: string): Promise<T> {
  try {
    return unwrap((await AxiosWithToken.post(url, body)).data) as T;
  } catch (e) {
    throw new Error(apiError(e, fallback));
  }
}

/** Drop empty strings so optional fields are left out. */
export const clean = (body: Record<string, any>) =>
  Object.fromEntries(Object.entries(body).filter(([, v]) => v !== '' && v !== undefined));
