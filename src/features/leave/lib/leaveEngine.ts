/**
 * Leave engine — pure functions shared by every Leave page.
 *
 * Rules follow OrangeHRM:
 *  - Days are counted against the Work Week (full / half / non-working) and Holidays
 *    (full / half, optionally recurring). Weekends and holidays deduct nothing.
 *  - Partial days: single-day requests take a Duration; multi-day requests can mark
 *    All / Start / End / Start & End days as half-day or specific-time.
 *  - Specify Time converts hours to days at 8 hours per day.
 *  - Status per day: pending | approved | rejected | cancelled.
 *    Approved days show as "Scheduled" until the date passes, then "Taken".
 *  - Balance = entitlement − (pending + scheduled + taken).
 */

import { addDays, addYears, differenceInCalendarDays, format, isValid, parseISO, subYears } from 'date-fns';
import type {
  DayLength,
  DurationSpec,
  Holiday,
  LeaveApplicationInput,
  LeaveBalance,
  LeaveDay,
  LeaveDisplayStatus,
  LeavePeriod,
  LeavePeriodConfig,
  LeaveRequest,
  WorkWeek,
  Entitlement,
} from '../types';

export const HOURS_PER_DAY = 8;
const fmt = (d: Date) => format(d, 'yyyy-MM-dd');
export const todayStr = () => fmt(new Date());

/** Iterate yyyy-MM-dd strings from start to end inclusive. */
export function eachDate(start: string, end: string): string[] {
  const out: string[] = [];
  for (let d = parseISO(start); fmt(d) <= end; d = addDays(d, 1)) out.push(fmt(d));
  return out;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** A complete, sane yyyy-MM-dd (date inputs emit partial years like 0002-… while typing). */
export function isValidDateStr(s?: string): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseISO(s);
  return isValid(d) && d.getFullYear() >= 1900 && d.getFullYear() <= 2200;
}

/** Longest range we will expand day-by-day (a leave period is at most 366 days). */
export const MAX_RANGE_DAYS = 366;
export const formatDays = (n: number) => `${round2(n).toFixed(2)}`;

// ---------------------------------------------------------------------------
// Leave period
// ---------------------------------------------------------------------------

/** The leave period that contains `date`. */
export function getPeriodFor(config: LeavePeriodConfig, date: string = todayStr()): LeavePeriod {
  const d = parseISO(isValidDateStr(date) ? date : todayStr());
  const mm = String(config.startMonth).padStart(2, '0');
  const dd = String(config.startDay).padStart(2, '0');
  let start = parseISO(`${d.getFullYear()}-${mm}-${dd}`);
  if (start > d) start = subYears(start, 1);
  const end = addDays(addYears(start, 1), -1);
  return { start: fmt(start), end: fmt(end) };
}

/** Previous, current and next leave periods (for selectors). */
export function getPeriodOptions(config: LeavePeriodConfig, date: string = todayStr()): LeavePeriod[] {
  const current = getPeriodFor(config, date);
  const prev = getPeriodFor(config, fmt(addDays(parseISO(current.start), -1)));
  const next = getPeriodFor(config, fmt(addDays(parseISO(current.end), 1)));
  return [prev, current, next];
}

/** "2026 (1 Jan - 31 Dec)" for a calendar-year leave period (AHNi, Manual 5.5.1), else the date range. */
export const periodLabel = (p: LeavePeriod) =>
  p.start.slice(5) === '01-01' && p.end.slice(5) === '12-31' && p.start.slice(0, 4) === p.end.slice(0, 4)
    ? `${p.start.slice(0, 4)} (1 Jan - 31 Dec)`
    : `${format(parseISO(p.start), 'dd MMM yyyy')} – ${format(parseISO(p.end), 'dd MMM yyyy')}`;

// ---------------------------------------------------------------------------
// Working days
// ---------------------------------------------------------------------------

export function holidayOn(date: string, holidays: Holiday[]): Holiday | undefined {
  const md = date.slice(5);
  // Recurring holidays repeat from their first year onwards (not backwards)
  return holidays.find(h => h.date === date || (h.isRecurring && h.date.slice(5) === md && date >= h.date));
}

/** How much of `date` is a working day (0, 0.5 or 1) and why. */
export function workingFraction(
  date: string,
  workWeek: WorkWeek,
  holidays: Holiday[]
): { fraction: number; note?: string; isHoliday?: boolean } {
  const dayType = workWeek[parseISO(date).getDay()];
  if (dayType === 'non_working') return { fraction: 0, note: 'Non-working day' };
  const base = dayType === 'half' ? 0.5 : 1;
  const holiday = holidayOn(date, holidays);
  if (holiday) {
    if (holiday.length === 'full') return { fraction: 0, note: `Holiday: ${holiday.name}`, isHoliday: true };
    return { fraction: Math.min(base, 0.5), note: `Half-day holiday: ${holiday.name}` };
  }
  return { fraction: base, note: dayType === 'half' ? 'Half working day' : undefined };
}

export function hoursBetween(start?: string, end?: string): number {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  return Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
}

export function durationFraction(spec: DurationSpec): number {
  switch (spec.length) {
    case 'full':
      return 1;
    case 'half_morning':
    case 'half_afternoon':
      return 0.5;
    case 'specify_time':
      return Math.min(1, hoursBetween(spec.startTime, spec.endTime) / HOURS_PER_DAY);
  }
}

export const DAY_LENGTH_LABEL: Record<DayLength | 'non_working' | 'holiday', string> = {
  full: 'Full Day',
  half_morning: 'Half Day – Morning',
  half_afternoon: 'Half Day – Afternoon',
  specify_time: 'Specify Time',
  non_working: 'Non-working day',
  holiday: 'Holiday',
};

/** Validate an application; returns a list of human-readable errors. */
export function validateApplication(
  input: LeaveApplicationInput,
  periodConfig: LeavePeriodConfig
): string[] {
  const errors: string[] = [];
  if (!input.employeeId) errors.push('Select an employee');
  if (!input.leaveTypeId) errors.push('Select a leave type');
  if (!input.fromDate) errors.push('Select a From date');
  else if (!isValidDateStr(input.fromDate)) errors.push('Enter a valid From date');
  if (!input.toDate) errors.push('Select a To date');
  else if (!isValidDateStr(input.toDate)) errors.push('Enter a valid To date');
  if (isValidDateStr(input.fromDate) && isValidDateStr(input.toDate)) {
    if (input.toDate < input.fromDate) errors.push('To date must be on or after From date');
    const p = getPeriodFor(periodConfig, input.fromDate);
    if (input.toDate > p.end)
      errors.push(`Leave can't span two leave periods — the current period ends ${format(parseISO(p.end), 'dd MMM yyyy')}`);
  }
  const checkTime = (spec: DurationSpec, label: string) => {
    if (spec.length !== 'specify_time') return;
    if (!spec.startTime || !spec.endTime) errors.push(`${label}: enter From and To times`);
    else if (spec.endTime <= spec.startTime) errors.push(`${label}: To time must be after From time`);
    else if (hoursBetween(spec.startTime, spec.endTime) > HOURS_PER_DAY)
      errors.push(`${label}: can't exceed ${HOURS_PER_DAY} hours`);
  };
  if (input.fromDate && input.fromDate === input.toDate) checkTime(input.singleDay, 'Duration');
  else {
    if (['all', 'start', 'start_end'].includes(input.partialDays))
      checkTime(input.startDuration, input.partialDays === 'all' ? 'Partial days' : 'Start day');
    if (['end', 'start_end'].includes(input.partialDays)) checkTime(input.endDuration, 'End day');
  }
  return errors;
}

/** Build the per-day breakdown for an application. */
export function buildLeaveDays(
  input: Pick<LeaveApplicationInput, 'fromDate' | 'toDate' | 'singleDay' | 'partialDays' | 'startDuration' | 'endDuration'>,
  workWeek: WorkWeek,
  holidays: Holiday[],
  status: LeaveDay['status'] = 'pending'
): LeaveDay[] {
  if (!isValidDateStr(input.fromDate) || !isValidDateStr(input.toDate) || input.toDate < input.fromDate) return [];
  if (differenceInCalendarDays(parseISO(input.toDate), parseISO(input.fromDate)) >= MAX_RANGE_DAYS) return [];
  const dates = eachDate(input.fromDate, input.toDate);
  const single = dates.length === 1;

  return dates.map((date, i) => {
    const { fraction, note, isHoliday } = workingFraction(date, workWeek, holidays);
    if (fraction === 0) {
      return { date, length: isHoliday ? 'holiday' : 'non_working', days: 0, note, status };
    }
    let spec: DurationSpec = { length: 'full' };
    if (single) spec = input.singleDay;
    else {
      const isStart = i === 0;
      const isEnd = i === dates.length - 1;
      const p = input.partialDays;
      if (p === 'all') spec = input.startDuration;
      else if ((p === 'start' || p === 'start_end') && isStart) spec = input.startDuration;
      else if ((p === 'end' || p === 'start_end') && isEnd) spec = input.endDuration;
    }
    const days = round2(Math.min(fraction, durationFraction(spec)));
    return {
      date,
      length: spec.length,
      ...(spec.length === 'specify_time' && { startTime: spec.startTime, endTime: spec.endTime }),
      days,
      note,
      status,
    };
  });
}

export const sumDays = (days: LeaveDay[]) => round2(days.reduce((s, d) => s + d.days, 0));

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

export function displayStatus(day: LeaveDay, today: string = todayStr()): LeaveDisplayStatus {
  if (day.status === 'approved') return day.date < today ? 'taken' : 'scheduled';
  return day.status;
}

export const STATUS_LABEL: Record<LeaveDisplayStatus, string> = {
  pending: 'Pending Approval',
  scheduled: 'Scheduled',
  taken: 'Taken',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export const STATUS_ORDER: LeaveDisplayStatus[] = ['pending', 'scheduled', 'taken', 'rejected', 'cancelled'];

/** OrangeHRM-style summary, e.g. [{status:'scheduled', days:2}, {status:'pending', days:1}]. */
export function requestStatusSummary(
  req: LeaveRequest,
  today: string = todayStr()
): { status: LeaveDisplayStatus; days: number }[] {
  const map = new Map<LeaveDisplayStatus, number>();
  for (const d of req.days) {
    if (d.days <= 0) continue;
    const s = displayStatus(d, today);
    map.set(s, round2((map.get(s) || 0) + d.days));
  }
  return STATUS_ORDER.filter(s => map.has(s)).map(s => ({ status: s, days: map.get(s)! }));
}

/** Single status for filtering/badges: the "most actionable" one present. */
export function primaryStatus(req: LeaveRequest, today: string = todayStr()): LeaveDisplayStatus {
  const summary = requestStatusSummary(req, today);
  return summary[0]?.status ?? 'cancelled';
}

export const requestDays = (req: LeaveRequest) => sumDays(req.days);

export const hasStatus = (req: LeaveRequest, status: LeaveDisplayStatus, today = todayStr()) =>
  req.days.some(d => d.days > 0 && displayStatus(d, today) === status);

// ---------------------------------------------------------------------------
// Balance
// ---------------------------------------------------------------------------

export function getBalance(
  employeeId: string,
  leaveTypeId: string,
  period: LeavePeriod,
  entitlements: Entitlement[],
  requests: LeaveRequest[],
  today: string = todayStr()
): LeaveBalance {
  const entitled = round2(
    entitlements
      .filter(e => e.employeeId === employeeId && e.leaveTypeId === leaveTypeId && e.periodStart === period.start)
      .reduce((s, e) => s + e.days, 0)
  );
  let pending = 0;
  let scheduled = 0;
  let taken = 0;
  for (const r of requests) {
    if (r.employeeId !== employeeId || r.leaveTypeId !== leaveTypeId) continue;
    for (const d of r.days) {
      if (d.date < period.start || d.date > period.end || d.days <= 0) continue;
      const s = displayStatus(d, today);
      if (s === 'pending') pending += d.days;
      else if (s === 'scheduled') scheduled += d.days;
      else if (s === 'taken') taken += d.days;
    }
  }
  pending = round2(pending);
  scheduled = round2(scheduled);
  taken = round2(taken);
  return { entitled, pending, scheduled, taken, available: round2(entitled - pending - scheduled - taken) };
}

// ---------------------------------------------------------------------------
// Overlaps
// ---------------------------------------------------------------------------

/** Clock range a day occupies, for overlap checks. */
function dayRange(day: Pick<LeaveDay, 'length' | 'startTime' | 'endTime'>): [string, string] {
  switch (day.length) {
    case 'half_morning':
      return ['08:00', '12:00'];
    case 'half_afternoon':
      return ['12:00', '17:00'];
    case 'specify_time':
      return [day.startTime || '00:00', day.endTime || '23:59'];
    default:
      return ['00:00', '23:59'];
  }
}

/** Existing pending/approved days of the employee that clash with `newDays`. */
export function findOverlaps(
  employeeId: string,
  newDays: LeaveDay[],
  requests: LeaveRequest[],
  ignoreRequestId?: string
): { date: string; requestId: string }[] {
  const clashes: { date: string; requestId: string }[] = [];
  for (const nd of newDays) {
    if (nd.days <= 0) continue;
    const [ns, ne] = dayRange(nd);
    for (const r of requests) {
      if (r.employeeId !== employeeId || r.id === ignoreRequestId) continue;
      for (const d of r.days) {
        if (d.date !== nd.date || d.days <= 0) continue;
        if (d.status !== 'pending' && d.status !== 'approved') continue;
        const [es, ee] = dayRange(d);
        if (ns < ee && es < ne) clashes.push({ date: nd.date, requestId: r.id });
      }
    }
  }
  return clashes;
}
