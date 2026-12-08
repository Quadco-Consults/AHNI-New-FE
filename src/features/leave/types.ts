/**
 * Leave Management (OrangeHRM-style) — domain types
 */

export type UserRole = 'employee' | 'supervisor' | 'admin';

export interface LeaveEmployee {
  id: string; // shares ids with the Time Management module
  employeeNo: string;
  name: string;
  email: string;
  jobTitle: string;
  department: string;
  location: string;
  supervisorId?: string; // reporting-to — default leave approver
  gender?: string; // MALE / FEMALE (known for the signed-in person)
  role: UserRole;
}

export interface LeaveType {
  id: string;
  name: string;
  /** Situational leave (e.g. maternity) is only applicable when the employee has an entitlement. */
  isSituational: boolean;
  isActive: boolean;
  color: string; // hex, used for badges / calendar dots
  /** Policy code from the server (AL, SL, ML, PL, BL, LWOP, PHL...). */
  code?: string;
}

/** Leave year start (OrangeHRM "Leave Period"). */
export interface LeavePeriodConfig {
  startMonth: number; // 1–12
  startDay: number; // 1–31
}

export interface LeavePeriod {
  start: string; // yyyy-MM-dd
  end: string; // yyyy-MM-dd
}

export type WorkDayType = 'full' | 'half' | 'non_working';
/** Index 0 = Sunday … 6 = Saturday */
export type WorkWeek = [WorkDayType, WorkDayType, WorkDayType, WorkDayType, WorkDayType, WorkDayType, WorkDayType];

export interface Holiday {
  id: string;
  name: string;
  date: string; // yyyy-MM-dd
  isRecurring: boolean; // repeats every year on the same month/day
  length: 'full' | 'half';
}

export interface Entitlement {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  periodStart: string;
  periodEnd: string;
  days: number;
  createdAt: string;
  createdById: string;
}

/** How much of a day is requested. */
export type DayLength = 'full' | 'half_morning' | 'half_afternoon' | 'specify_time';

export interface DurationSpec {
  length: DayLength;
  startTime?: string; // HH:mm — only for specify_time
  endTime?: string;
}

/** OrangeHRM "Partial Days" option for multi-day requests. */
export type PartialDays = 'none' | 'all' | 'start' | 'end' | 'start_end';

/** Stored status per day. "Scheduled" / "Taken" are derived from approved + date. */
export type LeaveDayStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type LeaveDisplayStatus = 'pending' | 'scheduled' | 'taken' | 'rejected' | 'cancelled';

export interface LeaveDay {
  date: string;
  /** 'non_working' / 'holiday' days are part of the range but deduct 0 days. */
  length: DayLength | 'non_working' | 'holiday';
  startTime?: string;
  endTime?: string;
  days: number; // days deducted (0, 0.5, 1, or hours/8)
  note?: string; // e.g. "Weekend", "Holiday: Christmas Day"
  status: LeaveDayStatus;
}

export interface LeaveComment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
  kind: 'comment' | 'action';
}

export interface LeaveRequest {
  id: string; // numeric string (keeps page titles clean)
  employeeId: string;
  leaveTypeId: string;
  fromDate: string;
  toDate: string;
  days: LeaveDay[];
  reason: string;
  backupPersonId?: string; // AHNi: who covers duties
  handoverNotes?: string; // AHNi
  approverId: string;
  appliedById: string; // differs from employeeId when assigned by an admin
  createdAt: string;
  comments: LeaveComment[];
}

export interface LeaveApplicationInput {
  employeeId: string;
  leaveTypeId: string;
  fromDate: string;
  toDate: string;
  /** Used when fromDate === toDate */
  singleDay: DurationSpec;
  /** Used for multi-day requests */
  partialDays: PartialDays;
  startDuration: DurationSpec; // for 'all', 'start', 'start_end'
  endDuration: DurationSpec; // for 'end', 'start_end'
  reason: string;
  backupPersonId?: string;
  handoverNotes?: string;
  approverId?: string; // optional override of the default (supervisor)
  /** Policy details (Manual 5.5.1 / 5.5.4 / 5.5.5), sent only for the leave types that use them. */
  expectedDeliveryDate?: string; // maternity
  childBirthDate?: string; // paternity
  holidayWorkedDate?: string; // day off in lieu of a public holiday worked
  returnIntentionConfirmed?: boolean; // leave without pay
}

export interface LeaveBalance {
  entitled: number;
  pending: number;
  scheduled: number;
  taken: number;
  available: number; // entitled − pending − scheduled − taken (OrangeHRM default)
}
