/**
 * Leave store — real data from the AHNi backend (hr/leave-package, hr/holidays,
 * hr/leave-balance, hr/leave-request, hr/employees, users/profile).
 *
 * Pages keep the same API as the old demo store (useLeaveState, balanceFor,
 * canApprove, leaveActions.*). Server rules (lib/leaveEngine mirrors them):
 *  - Leave year = calendar year, 1 January - 31 December (Manual 5.5.1: carry-over is "from one
 *    calendar year to the next"); working days Mon-Fri minus public holidays.
 *  - A request is approved / rejected / cancelled as a whole; a half day
 *    (morning / afternoon) is a single date.
 *  - Balances come from the server's counters (entitled, pending, booked).
 */
'use client';

import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import AxiosWithToken from '@/constants/api_management/MyHttpHelperWithToken';
import {
  buildLeaveDays,
  displayStatus,
  findOverlaps,
  formatDays,
  getPeriodFor,
  isValidDateStr,
  sumDays,
  todayStr,
  validateApplication,
} from '../lib/leaveEngine';
import type {
  Entitlement,
  Holiday,
  LeaveApplicationInput,
  LeaveBalance,
  LeaveComment,
  LeaveDay,
  LeaveEmployee,
  LeavePeriod,
  LeavePeriodConfig,
  LeaveRequest,
  LeaveType,
  WorkDayType,
  WorkWeek,
} from '../types';

/** AHNi rules (fixed on the server). */
export const AHNI_PERIOD: LeavePeriodConfig = { startMonth: 1, startDay: 1 };
export const AHNI_WORK_WEEK: WorkWeek = ['non_working', 'full', 'full', 'full', 'full', 'full', 'non_working'];

export interface ServerBalance {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  year: number;
  entitled: number;
  carriedForward: number;
  pending: number;
  booked: number; // scheduled + used on the server
  available: number;
  /** Server label for the leave year (the calendar year, e.g. "2026"). */
  yearLabel: string;
  /** Annual leave only: days earned so far this year (2.17 a month, Manual 5.5.1). */
  accrued?: number;
  /** Annual leave only: earned days not yet used or booked. */
  earnedAvailable?: number;
  /** Carried-over annual leave must be used by this date (Manual 5.5.1). */
  carriedForwardExpiresOn?: string;
  leaveTypeCode?: string;
}

/** Leave codes from the AHNi policy (backend modules/hr/policy.py). */
export const LEAVE_CODES = {
  annual: 'AL',
  sick: 'SL',
  maternity: 'ML',
  paternity: 'PL',
  bereavement: 'BL',
  withoutPay: 'LWOP',
  holidayInLieu: 'PHL',
} as const;

/**
 * Evidence to attach before submitting (policy.LEAVE_DOCUMENTS_REQUIRED):
 * {code: [minimum working days that need it, what to attach]}.
 */
export const LEAVE_DOCUMENTS_REQUIRED: Record<string, [number, string]> = {
  SL: [3, "a medical certificate from a doctor (sick leave of 3 or more consecutive working days)"],
  BL: [0, 'documentation of the death, such as a death certificate or obituary announcement'],
  ML: [0, "a medical practitioner's note giving the expected delivery date"],
  PL: [0, 'a birth announcement, birth certificate or adoption papers'],
  LWOP: [0, 'a medical report and your signed statement that you intend to return to work'],
};

/** What must be attached for this leave type and length, or undefined. */
export function documentsRequired(code: string | undefined, workDays: number): string | undefined {
  const rule = code ? LEAVE_DOCUMENTS_REQUIRED[code] : undefined;
  return rule && workDays >= rule[0] ? rule[1] : undefined;
}

/** Leave types governed by their own rule rather than a balance (maternity weeks, holiday worked). */
export const NO_BALANCE_CODES: string[] = ['ML', 'PHL'];

/** POST hr/leave-request/validate/ result (server rules, Manual 5.5). */
export interface ServerValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
  advanceDays: number;
  requiresMdApproval: boolean;
  available?: number;
  leaveYearLabel?: string;
  calculatedDays?: { totalDays: number; workDaysCount: number; weekendDays: number; holidayDays: number };
}

export interface LeaveDocumentRow {
  id: string;
  fileName: string;
  url?: string;
  description?: string;
}

/** Server fields kept on each request for the detail page. */
export interface ServerRequestExtras {
  status: string;
  rejectionReason?: string;
  isEmergency: boolean;
  workDays: number;
  approvedBy?: string;
  approvedAt?: string;
  submittedAt?: string;
  cancelledDays: string[];
  splitFrom?: string;
  leaveTypeCode?: string;
  advanceDays: number;
  requiresMdApproval: boolean;
  expectedDeliveryDate?: string;
  childBirthDate?: string;
  holidayWorkedDate?: string;
  returnIntentionConfirmed: boolean;
  documents: LeaveDocumentRow[];
}

/** The server fields of a request (empty object for unsaved ones). */
export const serverExtras = (r?: LeaveRequest): Partial<ServerRequestExtras> =>
  ((r as any)?._server as ServerRequestExtras | undefined) ?? {};

export interface LeaveState {
  currentUserId: string;
  periodConfig: LeavePeriodConfig;
  workWeek: WorkWeek;
  leaveTypes: LeaveType[];
  holidays: Holiday[];
  entitlements: Entitlement[];
  balances: ServerBalance[];
  requests: LeaveRequest[];
}

// ---------------------------------------------------------------------------
// Server access
// ---------------------------------------------------------------------------
const unwrap = (body: any): any => {
  let d = body;
  while (d && !Array.isArray(d) && typeof d === 'object' && 'data' in d && !('id' in d) && !('results' in d)) d = d.data;
  return d;
};
const listOf = (body: any): any[] => {
  const d = unwrap(body);
  return Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : [];
};
const get = async (url: string, params: Record<string, any> = {}) => (await AxiosWithToken.get(url, { params })).data;

/** Readable message from any API error. */
export function leaveApiError(e: any, fallback: string): string {
  const data = e?.response?.data;
  const found: string[] = [];
  const walk = (v: any) => {
    if (!v || found.length >= 3) return;
    if (typeof v === 'string') found.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (typeof v === 'object') {
      if (typeof v.error === 'string') return void found.push(v.error);
      if (typeof v.detail === 'string') found.push(v.detail);
      else if (typeof v.message === 'string' && !/^(Validation error|Successfully)/i.test(v.message)) found.push(v.message);
      ['errors', 'non_field_errors', 'to_date', 'from_date', 'employee', 'approver', 'date', 'name', 'leave_type',
        'expected_delivery_date', 'child_birth_date', 'holiday_worked_date', 'return_intention_confirmed', 'data'].forEach(k => walk(v[k]));
    }
  };
  walk(data);
  return found.length ? Array.from(new Set(found)).join(' · ') : fallback;
}

const fullName = (p: any) =>
  [p?.legal_firstname ?? p?.first_name, p?.legal_lastname ?? p?.last_name].filter(Boolean).join(' ') ||
  p?.full_name ||
  p?.email ||
  'Unknown';

const DURATION_TO_LENGTH: Record<string, 'full' | 'half_morning' | 'half_afternoon'> = {
  full_day: 'full',
  half_day_morning: 'half_morning',
  half_day_afternoon: 'half_afternoon',
};
const LENGTH_TO_DURATION: Record<string, string> = {
  full: 'full_day',
  half_morning: 'half_day_morning',
  half_afternoon: 'half_day_afternoon',
};
const STATUS_TO_DAY: Record<string, LeaveDay['status'] | undefined> = {
  pending_approval: 'pending',
  Pending: 'pending',
  approved: 'approved',
  Approved: 'approved',
  taken: 'approved',
  rejected: 'rejected',
  Rejected: 'rejected',
  cancelled: 'cancelled',
  // drafts (never submitted) are not shown
};

// ---------------------------------------------------------------------------
// Module cache (lets plain functions like getEmployee() read the loaded data)
// ---------------------------------------------------------------------------
interface Snapshot {
  state: LeaveState;
  me?: { userId: string; isAdmin: boolean; directReportUserIds: string[] };
  userToEmployee: Map<string, string>;
  ready: boolean;
}
const EMPTY: LeaveState = {
  currentUserId: '',
  periodConfig: AHNI_PERIOD,
  workWeek: AHNI_WORK_WEEK,
  leaveTypes: [],
  holidays: [],
  entitlements: [],
  balances: [],
  requests: [],
};
let snap: Snapshot = { state: EMPTY, userToEmployee: new Map(), ready: false };
let queryClientRef: ReturnType<typeof useQueryClient> | null = null;
const listeners = new Set<() => void>();
const publish = (next: Snapshot) => {
  snap = next;
  listeners.forEach(l => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Staff (live binding: filled once the employee list loads). */
export let employees: LeaveEmployee[] = [];
const extraPeople = new Map<string, LeaveEmployee>(); // approvers without a staff record

export const getEmployee = (id?: string): LeaveEmployee | undefined =>
  id ? employees.find(e => e.id === id) ?? extraPeople.get(id) : undefined;
export const employeeName = (id?: string) => getEmployee(id)?.name ?? '—';

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------
const KEYS = {
  me: ['leave', 'me'],
  employees: ['leave', 'employees'],
  types: ['leave', 'types'],
  holidays: ['leave', 'holidays'],
  balances: ['leave', 'balances'],
  requests: ['leave', 'requests'],
};

function useLeaveQueries() {
  const me = useQuery({
    queryKey: KEYS.me,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => unwrap(await get('users/profile/')),
  });
  const emps = useQuery({
    queryKey: KEYS.employees,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const rows = listOf(await get('hr/employees/', { size: 1000 }));
      // Ordinary staff only see their own HR record, so take colleagues (backup person, approver) from
      // the staff directory, which every staff member can read.
      try {
        const known = new Set(rows.map((e: any) => String(e.id)));
        for (const c of listOf(await get('users/directory/'))) {
          if (!c?.employee_id || known.has(String(c.employee_id))) continue;
          known.add(String(c.employee_id));
          rows.push({
            id: c.employee_id,
            user: { id: c.id, staff_id: c.staff_id, email: c.email },
            first_name: c.first_name,
            last_name: c.last_name,
            full_name: c.full_name,
            email: c.email,
            designation: c.position,
            department: c.department,
            location: c.location,
          });
        }
      } catch {
        // directory unavailable: keep the HR list
      }
      return rows;
    },
  });
  const types = useQuery({ queryKey: KEYS.types, queryFn: async () => listOf(await get('hr/leave-package/', { size: 200 })) });
  const hols = useQuery({ queryKey: KEYS.holidays, queryFn: async () => listOf(await get('hr/holidays/', { size: 500 })) });
  const bals = useQuery({ queryKey: KEYS.balances, queryFn: async () => listOf(await get('hr/leave-balance/', { size: 5000 })) });
  const reqs = useQuery({ queryKey: KEYS.requests, queryFn: async () => listOf(await get('hr/leave-request/', { size: 1000 })) });
  return { me, emps, types, hols, bals, reqs };
}

function buildSnapshot(q: ReturnType<typeof useLeaveQueries>): Snapshot {
  const meRaw = q.me.data;
  const empRows: any[] = q.emps.data || [];
  const userToEmployee = new Map<string, string>();
  empRows.forEach(e => {
    const uid = e.user?.id ?? e.user_id ?? (typeof e.user === 'string' ? e.user : undefined);
    if (uid) userToEmployee.set(String(uid), String(e.id));
  });
  const meUserId = meRaw?.id ? String(meRaw.id) : '';
  // HR: Django staff / superuser, or a role holding HR's leave permissions (the HR team has these,
  // not the staff flag, so they could not configure leave or act on other people's leave)
  const hrCodes = new Set(['change_leavepackage', 'approve_leave_request']);
  const holdsHrLeavePerm = (meRaw?.permissions || []).some((m: any) =>
    m?.module === 'hr' && (m.permissions || []).some((p: any) => hrCodes.has(p?.codename)));
  const isAdminUser = !!(meRaw?.is_staff || meRaw?.is_superuser || holdsHrLeavePerm);
  const directReportUserIds: string[] = (meRaw?.direct_reports || []).map((r: any) => String(r?.id ?? r));
  const supervisorUserId = meRaw?.supervisor?.id ? String(meRaw.supervisor.id) : undefined;

  const personFromUser = (userId?: string, name?: string): string | undefined => {
    if (!userId) return undefined;
    const emp = userToEmployee.get(userId);
    if (emp) return emp;
    const key = `user:${userId}`;
    if (!extraPeople.has(key))
      extraPeople.set(key, {
        id: key, employeeNo: '', name: name || 'Approver', email: '', jobTitle: '', department: '', location: '', role: 'supervisor',
      });
    return key;
  };

  employees = empRows.map(e => {
    const uid = String(e.user?.id ?? e.user_id ?? '');
    return {
      id: String(e.id),
      employeeNo: e.user?.staff_id || e.serial_id_code || '',
      name: fullName(e),
      email: e.effective_email || e.email || e.user?.email || '',
      jobTitle: e.designation?.name || e.position || '',
      department: e.department?.name || e.user?.department?.name || '',
      location: e.location?.name || '',
      supervisorId: uid === meUserId && supervisorUserId ? personFromUser(supervisorUserId, fullName(meRaw.supervisor)) : undefined,
      role: uid === meUserId ? (isAdminUser ? 'admin' : directReportUserIds.length ? 'supervisor' : 'employee') : 'employee',
      gender: uid === meUserId ? String(meRaw?.gender || '').toUpperCase() : (e.user?.gender || e.gender || undefined),
    } as LeaveEmployee;
  });
  // direct reports point at me
  const meEmp = userToEmployee.get(meUserId) || '';
  employees.forEach(e => {
    const uid = [...userToEmployee.entries()].find(([, emp]) => emp === e.id)?.[0];
    if (uid && directReportUserIds.includes(uid)) e.supervisorId = meEmp;
  });

  const leaveTypes: LeaveType[] = (q.types.data || []).map((t: any) => ({
    id: String(t.id),
    name: t.name,
    isSituational: false,
    isActive: t.is_active !== false,
    color: t.color || '#6b7280',
    code: t.code || undefined,
  }));
  const holidays: Holiday[] = (q.hols.data || []).map((h: any) => ({
    id: String(h.id), name: h.name, date: h.date, isRecurring: !!h.is_recurring, length: h.length === 'half' ? 'half' : 'full',
  }));
  const balances: ServerBalance[] = (q.bals.data || []).map((b: any) => ({
    id: String(b.id),
    employeeId: String(b.employee),
    leaveTypeId: String(b.leave_type?.id ?? b.leave_type),
    year: Number(b.year),
    entitled: Number(b.entitled || 0),
    carriedForward: Number(b.carried_forward || 0),
    pending: Number(b.pending || 0),
    booked: Number(b.scheduled || 0) + Number(b.used || 0),
    available: Number(b.available || 0),
    yearLabel: String(b.year_label || b.year),
    accrued: b.accrued !== undefined && b.accrued !== null ? Number(b.accrued) : undefined,
    earnedAvailable: b.earned_available !== undefined && b.earned_available !== null ? Number(b.earned_available) : undefined,
    carriedForwardExpiresOn: b.carried_forward_expires_on || undefined,
    leaveTypeCode: b.leave_type?.code || undefined,
  }));
  const entitlements: Entitlement[] = balances.map(b => {
    // Leave year = calendar year (Manual 5.5.1)
    const start = `${b.year}-01-01`;
    return {
      id: b.id,
      employeeId: b.employeeId,
      leaveTypeId: b.leaveTypeId,
      periodStart: start,
      periodEnd: `${b.year}-12-31`,
      days: Math.round((b.entitled + b.carriedForward) * 100) / 100,
      createdAt: '',
      createdById: '',
    };
  });
  const requests: LeaveRequest[] = [];
  for (const r of q.reqs.data || []) {
    const dayStatus = STATUS_TO_DAY[r.status];
    if (!dayStatus) continue;
    const length = DURATION_TO_LENGTH[r.duration] || 'full';
    const days = buildLeaveDays(
      {
        fromDate: r.from_date,
        toDate: r.to_date,
        singleDay: { length },
        partialDays: 'none',
        startDuration: { length: 'full' },
        endDuration: { length: 'full' },
      },
      AHNI_WORK_WEEK,
      holidays,
      dayStatus
    );
    requests.push({
      id: String(r.id),
      employeeId: String(r.employee),
      leaveTypeId: String(r.leave_type?.id ?? r.leave_type),
      fromDate: r.from_date,
      toDate: r.to_date,
      days,
      reason: r.reason === 'Pending reason update' ? '' : r.reason || '',
      backupPersonId: r.backup_person ? String(r.backup_person) : undefined,
      handoverNotes: r.handover_notes || undefined,
      approverId: personFromUser(r.approver?.id ? String(r.approver.id) : undefined, r.approver?.name) || '',
      appliedById: String(r.employee),
      createdAt: r.created_datetime || r.submitted_at || '',
      comments: [],
      // extras kept for the detail page
      ...({ _server: { status: r.status, rejectionReason: r.rejection_reason, isEmergency: !!r.is_emergency,
                        workDays: Number(r.work_days_count || 0), approvedBy: r.approved_by_detail?.name,
                        approvedAt: r.approved_at, submittedAt: r.submitted_at,
                        cancelledDays: Array.isArray(r.cancelled_days) ? r.cancelled_days : [],
                        splitFrom: r.split_from ? String(r.split_from) : undefined,
                        leaveTypeCode: r.leave_type?.code || undefined,
                        advanceDays: Number(r.advance_days || 0),
                        requiresMdApproval: !!r.requires_md_approval,
                        expectedDeliveryDate: r.expected_delivery_date || undefined,
                        childBirthDate: r.child_birth_date || undefined,
                        holidayWorkedDate: r.holiday_worked_date || undefined,
                        returnIntentionConfirmed: !!r.return_intention_confirmed,
                        documents: (Array.isArray(r.documents) ? r.documents : []).map((d: any) => ({
                          id: String(d.id), fileName: d.file_name || 'Document', url: d.file_url || d.file || undefined,
                          description: d.description || undefined,
                        })),
                      } satisfies ServerRequestExtras } as any),
    });
  }

  const ready = [q.me, q.emps, q.types, q.hols, q.bals, q.reqs].every(x => !x.isLoading);
  return {
    state: { ...EMPTY, currentUserId: meEmp, leaveTypes, holidays, entitlements, balances, requests },
    me: meUserId ? { userId: meUserId, isAdmin: isAdminUser, directReportUserIds } : undefined,
    userToEmployee,
    ready,
  };
}

// ---------------------------------------------------------------------------
// Hooks & selectors
// ---------------------------------------------------------------------------
export function useLeaveState(): LeaveState {
  queryClientRef = useQueryClient();
  const q = useLeaveQueries();
  const built = useMemo(
    () => buildSnapshot(q),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q.me.data, q.emps.data, q.types.data, q.hols.data, q.bals.data, q.reqs.data,
     q.me.isLoading, q.emps.isLoading, q.types.isLoading, q.hols.isLoading, q.bals.isLoading, q.reqs.isLoading]
  );
  useEffect(() => publish(built), [built]);
  // keep the plain-function view in step on this render too
  snap = built;
  return built.state;
}

/** True once every list has loaded. */
export function useLeaveReady(): boolean {
  return useSyncExternalStore(subscribe, () => snap.ready, () => false);
}

/** Refresh everything after a change (pages call this through leaveActions). */
const refresh = () => queryClientRef?.invalidateQueries({ queryKey: ['leave'] });

export function useCurrentUser(): LeaveEmployee {
  const s = useLeaveState();
  return (
    getEmployee(s.currentUserId) ?? {
      id: '', employeeNo: '', name: 'You', email: '', jobTitle: '', department: '', location: '', role: snap.me?.isAdmin ? 'admin' : 'employee',
    }
  );
}

export const isAdmin = (u?: LeaveEmployee) => u?.role === 'admin';
/** Default approver: the signed-in staff member's supervisor (else HR routing on the server). */
export const defaultApproverId = (employeeId: string) => getEmployee(employeeId)?.supervisorId ?? '';
/** Staff whose leave this user handles (direct reports; HR = everyone). */
export function subordinatesOf(user: LeaveEmployee): LeaveEmployee[] {
  if (isAdmin(user)) return employees.filter(e => e.id !== user.id);
  // direct reports, plus anyone who chose this user as their approver
  const chosenBy = new Set(snap.state.requests.filter(r => r.approverId === user.id).map(r => r.employeeId));
  return employees.filter(e => e.id !== user.id && (e.supervisorId === user.id || chosenBy.has(e.id)));
}

export function canApprove(user: LeaveEmployee, req: LeaveRequest): boolean {
  if (!user.id || req.employeeId === user.id) return false;
  return isAdmin(user) || req.approverId === user.id || getEmployee(req.employeeId)?.supervisorId === user.id;
}
export function canView(user: LeaveEmployee, req: LeaveRequest): boolean {
  return req.employeeId === user.id || canApprove(user, req);
}
/** Owners cancel pending / upcoming leave; HR can cancel anything still open. */
export function canCancel(user: LeaveEmployee, req: LeaveRequest): boolean {
  return req.employeeId === user.id || isAdmin(user);
}

export const leaveTypeById = (s: LeaveState, id?: string) => s.leaveTypes.find(t => t.id === id);
export const currentPeriod = (s: LeaveState) => getPeriodFor(s.periodConfig);
const periodYear = (p: LeavePeriod) => Number(p.start.slice(0, 4));

/** Balance from the server's counters; booked days are split into taken / scheduled by date. */
export function balanceFor(s: LeaveState, employeeId: string, leaveTypeId: string, period?: LeavePeriod): LeaveBalance {
  const p = period ?? currentPeriod(s);
  const b = s.balances.find(x => x.employeeId === employeeId && x.leaveTypeId === leaveTypeId && x.year === periodYear(p));
  if (!b) return { entitled: 0, pending: 0, scheduled: 0, taken: 0, available: 0 };
  const today = todayStr();
  let takenFromRequests = 0;
  for (const r of s.requests) {
    if (r.employeeId !== employeeId || r.leaveTypeId !== leaveTypeId) continue;
    for (const d of r.days) {
      if (d.date < p.start || d.date > p.end || d.days <= 0) continue;
      if (displayStatus(d, today) === 'taken') takenFromRequests += d.days;
    }
  }
  const taken = Math.min(b.booked, Math.round(takenFromRequests * 100) / 100);
  return {
    entitled: Math.round((b.entitled + b.carriedForward) * 100) / 100,
    pending: b.pending,
    scheduled: Math.round((b.booked - taken) * 100) / 100,
    taken,
    available: b.available,
  };
}

/** The server's balance row (with the annual-leave accrual figures), if any. */
export function serverBalanceFor(s: LeaveState, employeeId: string, leaveTypeId: string, period?: LeavePeriod) {
  const p = period ?? currentPeriod(s);
  return s.balances.find(x => x.employeeId === employeeId && x.leaveTypeId === leaveTypeId && x.year === periodYear(p));
}

/** Leave year label: the calendar year (Manual 5.5.1). */
export const leaveYearLabel = (p: LeavePeriod) =>
  p.start.slice(0, 4) === p.end.slice(0, 4) ? p.start.slice(0, 4) : `${p.start.slice(0, 4)} - ${p.end.slice(0, 4)}`;

/** Active leave types. */
export function applicableLeaveTypes(s: LeaveState, _employeeId: string, _period?: LeavePeriod): LeaveType[] {
  return s.leaveTypes.filter(t => t.isActive);
}

/**
 * Leave types that can be requested, straight from hr/leave-package/?is_active=true (retired types such
 * as EL / STL are switched off on the server). Falls back to the active types in the store while loading.
 */
export function useActiveLeaveTypes(s: LeaveState): LeaveType[] {
  const q = useQuery({
    queryKey: ['leave', 'types', 'active'],
    queryFn: async () => listOf(await get('hr/leave-package/', { is_active: 'true', size: 200 })),
  });
  return useMemo(() => {
    if (!q.data) return s.leaveTypes.filter(t => t.isActive);
    const ids = new Set(q.data.map((t: any) => String(t.id)));
    const known = s.leaveTypes.filter(t => ids.has(t.id));
    const extra = q.data
      .filter((t: any) => !known.some(k => k.id === String(t.id)))
      .map((t: any) => ({ id: String(t.id), name: t.name, isSituational: false, isActive: true, color: t.color || '#6b7280', code: t.code || undefined }));
    return [...known, ...extra].sort((a, b) => a.name.localeCompare(b.name));
  }, [q.data, s.leaveTypes]);
}

/** The policy code of a leave type id (AL, SL, ML ...). */
export const leaveTypeCode = (s: LeaveState, id?: string) => s.leaveTypes.find(t => t.id === id)?.code;

/** Server check of a request (POST hr/leave-request/validate/). Read-only. */
export async function validateOnServer(
  input: LeaveApplicationInput,
  opts: { mode: 'apply' | 'assign'; isEmergency?: boolean }
): Promise<ServerValidation> {
  const single = input.fromDate === input.toDate;
  try {
    const res = await AxiosWithToken.post('hr/leave-request/validate/', {
      leaveTypeId: input.leaveTypeId,
      fromDate: input.fromDate,
      toDate: input.toDate,
      duration: single ? LENGTH_TO_DURATION[input.singleDay.length] || 'full_day' : 'full_day',
      isEmergency: opts.isEmergency ? 'true' : 'false',
      ...(opts.mode === 'assign' && input.employeeId && { employeeId: input.employeeId }),
      expectedDeliveryDate: input.expectedDeliveryDate || null,
      childBirthDate: input.childBirthDate || null,
      holidayWorkedDate: input.holidayWorkedDate || null,
      returnIntentionConfirmed: !!input.returnIntentionConfirmed,
    });
    // The API wraps the result ({status, message, data: {valid, errors, ...}})
    const d = unwrap(res.data) || {};
    return {
      valid: !!d.valid,
      errors: Array.isArray(d.errors) ? d.errors.map(String) : [],
      warnings: Array.isArray(d.warnings) ? d.warnings.map(String) : [],
      advanceDays: Number(d.advanceDays || 0),
      requiresMdApproval: !!d.requiresMdApproval,
      available: d.available !== undefined ? Number(d.available) : undefined,
      leaveYearLabel: d.leaveYearLabel,
      calculatedDays: d.calculatedDays,
    };
  } catch (e) {
    return {
      valid: false,
      errors: [leaveApiError(e, "The leave rules couldn't be checked. Try again.")],
      warnings: [],
      advanceDays: 0,
      requiresMdApproval: false,
    };
  }
}

/** One approval step of a request (GET hr/leave-request/{id}/workflow/). */
export interface WorkflowStep {
  level: number;
  approver: string;
  approverEmail: string;
  status: string;
  comments?: string;
  approvedAt?: string | null;
  /** 'director' | 'md' | 'manager' | 'hr' ... (only when the server sends it). */
  role?: string;
}

export function useLeaveWorkflow(requestId?: string, enabled = true) {
  return useQuery<{ status: string; currentLevel: number; steps: WorkflowStep[] } | null>({
    queryKey: ['leave', 'workflow', requestId],
    enabled: !!requestId && enabled,
    retry: false,
    queryFn: async () => {
      try {
        const d = unwrap(await get(`hr/leave-request/${requestId}/workflow/`));
        if (!d || !Array.isArray(d.steps)) return null;
        return { status: String(d.status || ''), currentLevel: Number(d.currentLevel || 0), steps: d.steps };
      } catch {
        return null; // no workflow yet (draft / assigned leave)
      }
    },
  });
}

// ---------------------------------------------------------------------------
// Application preview (same rules as the server)
// ---------------------------------------------------------------------------
export interface ApplicationPreview {
  days: LeaveDay[];
  total: number;
  errors: string[];
  overlaps: { date: string; requestId: string }[];
  balance?: LeaveBalance;
  balanceAfter?: number;
  insufficient: boolean;
}

export function previewApplication(s: LeaveState, input: LeaveApplicationInput): ApplicationPreview {
  const errors = validateApplication(input, s.periodConfig);
  const single = input.fromDate && input.fromDate === input.toDate;
  if (!single && input.partialDays !== 'none') errors.push('Half days are for a single date. Make a separate request for it.');
  if ([input.singleDay, input.startDuration, input.endDuration].some(d => d.length === 'specify_time'))
    errors.push('Choose a full day or a half day (morning / afternoon).');
  const days = buildLeaveDays({ ...input, partialDays: 'none' }, s.workWeek, s.holidays);
  const total = sumDays(days);
  if (days.length && total <= 0) errors.push('These dates are all weekends or public holidays.');
  const overlaps = input.employeeId ? findOverlaps(input.employeeId, days, s.requests) : [];
  if (overlaps.length)
    errors.push(
      `Overlaps existing leave on ${[...new Set(overlaps.map(o => o.date))].map(d => format(parseISO(d), 'EEE d MMM')).join(', ')}`
    );
  let balance: LeaveBalance | undefined;
  let balanceAfter: number | undefined;
  if (input.employeeId && input.leaveTypeId && isValidDateStr(input.fromDate)) {
    balance = balanceFor(s, input.employeeId, input.leaveTypeId, getPeriodFor(s.periodConfig, input.fromDate));
    balanceAfter = Math.round((balance.available - total) * 100) / 100;
  }
  return { days, total, errors, overlaps, balance, balanceAfter, insufficient: balanceAfter !== undefined && balanceAfter < 0 };
}

type DayAction = 'approve' | 'reject' | 'cancel';
/** Whole-request actions: every counted day the action applies to. */
export const actionableDays = (req: LeaveRequest, action: DayAction) =>
  req.days.filter(d => {
    if (d.days <= 0) return false;
    if (action === 'cancel') return d.status === 'pending' || (d.status === 'approved' && displayStatus(d) === 'scheduled');
    return d.status === 'pending';
  });

// ---------------------------------------------------------------------------
// Comments (loaded per request)
// ---------------------------------------------------------------------------
export function useRequestComments(requestId?: string) {
  return useQuery<LeaveComment[]>({
    queryKey: ['leave', 'comments', requestId],
    enabled: !!requestId,
    queryFn: async () =>
      listOf(await get(`hr/leave-request/${requestId}/comments/`)).map((c: any) => ({
        id: String(c.id),
        authorId: c.author?.id ? snap.userToEmployee.get(String(c.author.id)) || `user:${c.author.id}` : '',
        authorName: c.author?.name || 'System',
        text: c.text,
        createdAt: c.created,
        kind: c.kind === 'action' ? 'action' : 'comment',
      })),
  });
}

// ---------------------------------------------------------------------------
// Actions (server calls; each refreshes the data)
// ---------------------------------------------------------------------------
const userIdOf = (personId?: string): string | undefined => {
  if (!personId) return undefined;
  if (personId.startsWith('user:')) return personId.slice(5);
  for (const [uid, emp] of snap.userToEmployee) if (emp === personId) return uid;
  return undefined;
};
const norm = (s: string) => s.trim().replace(/\s+/g, ' ');
const leaveCode = (name: string) =>
  (name.split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 4) || 'LT') + Math.random().toString(36).slice(2, 5).toUpperCase();

export const leaveActions = {
  setCurrentUser(_id: string) {
    /* the signed-in user */
  },

  /** Apply (create + submit) or Assign (HR: record and approve). */
  async submitApplication(
    input: LeaveApplicationInput,
    opts: {
      actorId: string;
      mode: 'apply' | 'assign';
      allowInsufficient?: boolean;
      isEmergency?: boolean;
      /** Evidence (medical certificate, birth / death documents ...), uploaded before submitting. */
      files?: File[];
    }
  ): Promise<{ request?: LeaveRequest; errors: string[] }> {
    const preview = previewApplication(snap.state, input);
    const errors = [...preview.errors];
    if (!input.reason.trim()) errors.push('Enter a reason for the leave');
    // Maternity and days off in lieu are limited by their own rules, not by a balance (server skip_balance)
    const skipBalance = NO_BALANCE_CODES.includes(leaveTypeCode(snap.state, input.leaveTypeId) ?? '');
    if (preview.insufficient && !skipBalance && !(opts.mode === 'assign' && opts.allowInsufficient)) {
      errors.push(`Not enough leave: ${formatDays(preview.balance!.available)} day(s) available, ${formatDays(preview.total)} requested`);
    }
    if (errors.length) return { errors };
    const body: Record<string, any> = {
      leave_type: input.leaveTypeId,
      from_date: input.fromDate,
      to_date: input.toDate,
      duration: input.fromDate === input.toDate ? LENGTH_TO_DURATION[input.singleDay.length] || 'full_day' : 'full_day',
      reason: norm(input.reason),
      is_emergency: !!opts.isEmergency,
      handover_notes: input.handoverNotes?.trim() || '',
      ...(input.backupPersonId && !input.backupPersonId.startsWith('user:') && { backup_person: input.backupPersonId }),
      // Policy details (Manual 5.5.1 / 5.5.4 / 5.5.5)
      expected_delivery_date: input.expectedDeliveryDate || null,
      child_birth_date: input.childBirthDate || null,
      holiday_worked_date: input.holidayWorkedDate || null,
      return_intention_confirmed: !!input.returnIntentionConfirmed,
    };
    const upload = async (id: string) => {
      for (const file of opts.files || []) {
        const form = new FormData();
        form.append('file', file);
        form.append('description', file.name);
        await AxiosWithToken.post(`hr/leave-request/${id}/upload_document/`, form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
    };
    const approverUser = userIdOf(input.approverId);
    try {
      let id: string;
      if (opts.mode === 'assign') {
        const res = await AxiosWithToken.post('hr/leave-request/assign/', {
          ...body,
          employee: input.employeeId,
          approve_now: true,
          allow_insufficient: !!opts.allowInsufficient,
        });
        id = String(unwrap(res.data).id);
        // Assigned leave is already recorded; attach the evidence to it.
        try {
          await upload(id);
        } catch (e) {
          await refresh();
          return { request: { id } as LeaveRequest, errors: [leaveApiError(e, 'The leave was assigned but a document could not be uploaded. Open the request and try again.')] };
        }
      } else {
        const res = await AxiosWithToken.post('hr/leave-request/', { ...body, ...(approverUser && { approver: approverUser }) });
        id = String(unwrap(res.data).id);
        try {
          await upload(id);
          await AxiosWithToken.post(`hr/leave-request/${id}/submit/`, approverUser ? { approver_id: approverUser } : {});
        } catch (e) {
          // don't leave a half-made draft behind
          await AxiosWithToken.delete(`hr/leave-request/${id}/`).catch(() => undefined);
          throw e;
        }
      }
      await refresh();
      return { request: { id } as LeaveRequest, errors: [] };
    } catch (e) {
      return { errors: [leaveApiError(e, "The leave request couldn't be saved.")] };
    }
  },

  /**
   * Cancel some days of a request (OrangeHRM style); they go back to the balance. Cancelling days
   * in the middle of approved leave splits it into two requests. Returns an error message or undefined.
   */
  async cancelDays(requestId: string, dates: string[], reason: string): Promise<{ error?: string; message?: string }> {
    try {
      const res = await AxiosWithToken.post(`hr/leave-request/${requestId}/cancel-days/`, { dates, reason });
      await refresh();
      let d: any = res.data;
      while (d && typeof d === 'object' && !('returned_days' in d) && 'data' in d) d = d.data;
      const parts = Array.isArray(d?.parts) ? d.parts.length : 0;
      return {
        message: `${dates.length} day(s) cancelled and returned to the balance` +
          (parts ? `. The later days are now a separate request.` : ''),
      };
    } catch (e) {
      return { error: leaveApiError(e, "The days couldn't be cancelled.") };
    }
  },

  /** Approve / reject / cancel the whole request. Returns 1 on success, 0 otherwise (error in `.error`). */
  async actOnDays(
    requestId: string,
    action: DayAction,
    _actorId: string,
    opts: { dates?: string[]; comment?: string } = {}
  ): Promise<number> {
    try {
      if (action === 'approve') await AxiosWithToken.post(`hr/leave-request/${requestId}/approve/`, { comments: opts.comment || '' });
      else if (action === 'reject')
        await AxiosWithToken.post(`hr/leave-request/${requestId}/reject/`, { reason: opts.comment?.trim() || 'Not approved' });
      else {
        await AxiosWithToken.post(`hr/leave-request/${requestId}/cancel/`);
        if (opts.comment?.trim())
          await AxiosWithToken.post(`hr/leave-request/${requestId}/comments/`, { text: opts.comment.trim() }).catch(() => undefined);
      }
      leaveActions.lastError = '';
      await refresh();
      return 1;
    } catch (e) {
      leaveActions.lastError = leaveApiError(e, `The request couldn't be ${action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'cancelled'}.`);
      return 0;
    }
  },
  lastError: '',

  async addComment(requestId: string, _actorId: string, text: string): Promise<string | undefined> {
    if (!text.trim()) return 'Write a comment first.';
    try {
      await AxiosWithToken.post(`hr/leave-request/${requestId}/comments/`, { text: text.trim() });
      await queryClientRef?.invalidateQueries({ queryKey: ['leave', 'comments', requestId] });
      return undefined;
    } catch (e) {
      return leaveApiError(e, "The comment couldn't be added.");
    }
  },

  // ----- configuration (leave year and work week are fixed for AHNi) -----
  setPeriodConfig(_cfg: LeavePeriodConfig): string | undefined {
    return 'The AHNi leave year is the calendar year, 1 January - 31 December (Manual 5.5.1).';
  },
  setWorkDay(_index: number, _type: WorkDayType) {
    /* fixed: Monday – Friday */
  },

  async addLeaveType(input: { name: string; isSituational: boolean; color: string; days?: number }): Promise<string | undefined> {
    const name = norm(input.name);
    if (!name) return 'Name is required';
    if (snap.state.leaveTypes.some(t => t.name.toLowerCase() === name.toLowerCase())) return `“${name}” already exists`;
    try {
      await AxiosWithToken.post('hr/leave-package/', {
        name, code: leaveCode(name), color: input.color, is_active: true, max_days_per_year: input.days ?? 0,
        includes_weekends: false, includes_holidays: false,
      });
      await refresh();
      return undefined;
    } catch (e) {
      return leaveApiError(e, "The leave type couldn't be added.");
    }
  },

  async updateLeaveType(id: string, patch: Partial<Omit<LeaveType, 'id'>>): Promise<string | undefined> {
    const body: Record<string, any> = {};
    if (patch.name !== undefined) {
      const name = norm(patch.name);
      if (!name) return 'Name is required';
      if (snap.state.leaveTypes.some(t => t.id !== id && t.name.toLowerCase() === name.toLowerCase())) return `“${name}” already exists`;
      body.name = name;
    }
    if (patch.isActive !== undefined) body.is_active = patch.isActive;
    if (patch.color !== undefined) body.color = patch.color;
    try {
      await AxiosWithToken.patch(`hr/leave-package/${id}/`, body);
      await refresh();
      return undefined;
    } catch (e) {
      return leaveApiError(e, "The leave type couldn't be saved.");
    }
  },

  async deleteLeaveType(id: string): Promise<string | undefined> {
    try {
      await AxiosWithToken.delete(`hr/leave-package/${id}/`);
      await refresh();
      return undefined;
    } catch (e) {
      return leaveApiError(e, 'This leave type has entitlements or leave records — switch it off instead');
    }
  },

  async saveHoliday(
    input: Omit<Holiday, 'id'> & { id?: string; federalGovernmentDesignation?: boolean }
  ): Promise<string | undefined> {
    const name = norm(input.name);
    if (!name) return 'Name is required';
    if (!input.date) return 'Date is required';
    const body = {
      name, date: input.date, is_recurring: input.isRecurring, length: input.length,
      // Manual 5.5.1: lets HR record a holiday beyond 16 a year when the Federal Government declares it
      federal_government_designation: !!input.federalGovernmentDesignation,
    };
    try {
      if (input.id) await AxiosWithToken.patch(`hr/holidays/${input.id}/`, body);
      else await AxiosWithToken.post('hr/holidays/', body);
      await refresh();
      return undefined;
    } catch (e) {
      return leaveApiError(e, "The holiday couldn't be saved.");
    }
  },

  async deleteHoliday(id: string): Promise<string | undefined> {
    try {
      await AxiosWithToken.delete(`hr/holidays/${id}/`);
      await refresh();
      return undefined;
    } catch (e) {
      return leaveApiError(e, "The holiday couldn't be deleted.");
    }
  },

  // ----- entitlements -----
  /** Adds days (tops up an existing entitlement for that type and leave year). */
  async addEntitlements(input: {
    employeeIds: string[];
    leaveTypeId: string;
    period: LeavePeriod;
    days: number;
    actorId: string;
  }): Promise<{ created: number; updated: number; error?: string }> {
    if (!input.employeeIds.length) return { created: 0, updated: 0, error: 'Select at least one employee' };
    if (!input.leaveTypeId) return { created: 0, updated: 0, error: 'Select a leave type' };
    if (!(input.days > 0) || input.days > 365) return { created: 0, updated: 0, error: 'Entitlement must be between 0 and 365 days' };
    try {
      const res = await AxiosWithToken.post('hr/leave-balance/bulk/', {
        employee_ids: input.employeeIds, leave_type: input.leaveTypeId, year: periodYear(input.period), days: input.days, mode: 'add',
      });
      const d = unwrap(res.data) || {};
      await refresh();
      return { created: Number(d.created || 0), updated: Number(d.updated || 0) };
    } catch (e) {
      return { created: 0, updated: 0, error: leaveApiError(e, "The entitlements couldn't be added.") };
    }
  },

  async updateEntitlement(id: string, days: number): Promise<string | undefined> {
    if (!(days >= 0) || days > 365) return 'Entitlement must be between 0 and 365 days';
    const b = snap.state.balances.find(x => x.id === id);
    try {
      await AxiosWithToken.patch(`hr/leave-balance/${id}/`, { entitled: Math.max(0, days - (b?.carriedForward || 0)) });
      await refresh();
      return undefined;
    } catch (e) {
      return leaveApiError(e, "The entitlement couldn't be saved.");
    }
  },

  async deleteEntitlement(id: string): Promise<string | undefined> {
    try {
      await AxiosWithToken.delete(`hr/leave-balance/${id}/`);
      await refresh();
      return undefined;
    } catch (e) {
      return leaveApiError(e, "The entitlement couldn't be deleted.");
    }
  },

  resetDemo() {
    /* real data: nothing to reset */
  },
};

export type { DayAction };
