/**
 * Time Management Types (OrangeHRM-style)
 */

export type TimesheetStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type TimePeriodType = 'weekly' | 'bi-weekly' | 'monthly' | 'semi-monthly';
export type EntryMode = 'duration' | 'from-to';

// Employee
export interface Employee {
  id: string;
  name: string;
  email: string;
  jobTitle: string;
  department: string;
  supervisorId?: string;
  supervisorName?: string;
}

// Project
export interface Project {
  id: string;
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
  startDate: string;
  endDate?: string;
  activities: Activity[];
}

// Activity
export interface Activity {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  isActive: boolean;
}

// Time Entry
export interface TimeEntry {
  id: string;
  timesheetId: string;
  date: string; // YYYY-MM-DD
  projectId: string;
  projectName?: string;
  activityId: string;
  activityName?: string;

  // Activity source:
  //  - 'project': activityId is one of the activities configured for the project
  //               (Time Management → Project Activities)
  //  - 'custom' : a one-off activity typed on the entry (customActivity), not on the list
  activityType?: 'project' | 'custom';
  customActivity?: string;

  // Time tracking - either duration OR from/to
  duration?: number; // Hours in decimal (e.g., 1.5 = 1h 30m)
  startTime?: string; // HH:mm format
  endTime?: string; // HH:mm format

  comment?: string;

  createdAt?: string;
  updatedAt?: string;
}

// Blocked Date (weekends, holidays, leave)
export interface BlockedDate {
  date: string; // YYYY-MM-DD
  reason: string;
  type: 'weekend' | 'holiday' | 'leave';
}

// Timesheet
export interface Timesheet {
  id: string;
  employeeId: string;
  employeeName?: string;
  employeeEmail?: string;
  employeeJobTitle?: string;
  employeeDepartment?: string;

  // Period
  periodType: TimePeriodType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD

  // Status & Workflow
  status: TimesheetStatus;

  // Approval
  approverId?: string;
  approverName?: string;
  supervisorEmail?: string;
  submittedAt?: string;
  approvedAt?: string;
  approvedBy?: string;
  rejectedAt?: string;
  rejectedBy?: string;
  rejectionReason?: string;
  rejectionComment?: string;
  approvalComments?: string;

  // Entries
  entries: TimeEntry[];
  totalHours: number;

  // Blocked dates for this period
  blockedDates: BlockedDate[];

  // Audit
  createdAt: string;
  updatedAt: string;
}

// Activity Summary (for pie chart)
export interface ActivitySummary {
  projectId: string;
  projectName: string;
  activityId: string;
  activityName: string;
  hours: number;
  percentage: number;
}

// Daily Summary
export interface DailySummary {
  date: string; // YYYY-MM-DD
  totalHours: number;
  entries: TimeEntry[];
  isBlocked: boolean;
  blockReason?: string;
}

// Weekly Summary
export interface WeeklySummary {
  weekStart: string; // YYYY-MM-DD
  weekEnd: string; // YYYY-MM-DD
  dailySummaries: DailySummary[];
  totalHours: number;
  activityBreakdown: ActivitySummary[];
}

// Filters
export interface TimesheetFilters {
  status?: TimesheetStatus;
  startDate?: string;
  endDate?: string;
  employeeId?: string;
  projectId?: string;
  search?: string;
}

// Dashboard Stats
export interface TimesheetStats {
  totalSubmitted: number;
  totalApproved: number;
  totalRejected: number;
  totalDraft: number;
  totalHoursThisWeek: number;
  totalHoursThisMonth: number;
  pendingApprovals: number;
}

// Reports
export interface ProjectTimeReport {
  projectId: string;
  projectName: string;
  totalHours: number;
  employeeCount: number;
  avgHoursPerEmployee: number;
  status: 'on-track' | 'behind' | 'ahead';
}

export interface EmployeeUtilizationReport {
  employeeId: string;
  employeeName: string;
  department: string;
  totalHours: number;
  utilization: number; // Percentage
  overtimeHours: number;
  projectsCount: number;
}
