/**
 * ⓘ help text for the Leave module.
 * Plain language; describe what to enter, the rule the system applies, and an example.
 * HR should review wording against AHNi leave policy before go-live.
 */

import type { FieldHelp } from '@/components/ui/info-tip';

export const leaveHelp = {
  // ----- Apply / Assign -----
  employee: {
    text: 'The employee this leave is for. You can only assign leave to people you supervise (HR admins can assign to anyone).',
  },
  leaveType: {
    text: 'The kind of leave you are taking. Each type has its own entitlement and balance.',
    rules: [
      'Maternity / Paternity only appear if you have an entitlement for them.',
      'Your available balance for the chosen type is shown below the field.',
    ],
  },
  balance: {
    text: 'Days you can still book for this leave type in the current leave period.',
    rules: ['Available = Entitled − Pending − Scheduled − Taken', 'Pending requests count against your balance until they are approved or rejected.'],
  },
  fromDate: {
    text: 'First day of your leave.',
    rules: ['Leave cannot start in one leave period and end in the next.', 'The To date moves with it automatically.'],
  },
  toDate: {
    text: 'Last day of your leave (inclusive). For a single day, use the same date as From.',
    example: 'Fri 20 Nov → Mon 23 Nov deducts 2 days — the weekend is not counted.',
  },
  duration: {
    text: 'How much of the day you are off.',
    rules: ['Full Day = 1 day', 'Half Day (Morning or Afternoon) = 0.5 day', 'Specify Time = hours ÷ 8 (e.g. 2 hours = 0.25 day)'],
  },
  partialDays: {
    text: 'For leave spanning several days where some days are only part-days.',
    rules: [
      'None — every day is a full day',
      'All Days — every day uses the duration below',
      'Start / End Day Only — only that day is partial',
      'Start and End Day — both ends are partial',
    ],
    example: 'Mon–Wed with Wednesday afternoon back at work → End Day Only + Half Day – Morning (2.5 days).',
  },
  specifyTime: {
    text: 'The hours you will be away. Converted to days at 8 hours per day; maximum 8 hours.',
    example: '09:00 – 11:00 = 0.25 day',
  },
  reason: {
    text: 'Briefly say why you need the leave. Your approver sees this.',
    example: 'Family visit to Jos; Malaria — doctor’s note sent to HR.',
  },
  approver: {
    text: 'Who approves this request. It defaults to your supervisor; only change it if your supervisor has asked someone else to cover approvals.',
  },
  backupPerson: {
    text: 'The colleague who will cover your duties while you are away. They should agree before you apply.',
  },
  handoverNotes: {
    text: 'What your backup needs to know: ongoing tasks, deadlines, where files are, who to contact.',
    example: 'Weekly report drafted on the shared drive; vendor follow-up due Thursday — contact details in the tracker.',
  },
  leaveSummary: {
    text: 'Day-by-day breakdown of what will be deducted. Weekends, non-working days and public holidays show as 0.',
  },
  assignNote: {
    text: 'Leave assigned by HR or a supervisor is approved immediately and shows as Scheduled. If it exceeds the balance you will be asked to confirm.',
  },

  // ----- Dashboard / lists -----
  balances: {
    text: 'Your entitlement and what is left for each leave type in the current leave period.',
    rules: ['Taken — approved days already in the past', 'Scheduled — approved days still to come', 'Pending — awaiting approval'],
  },
  onLeaveToday: {
    text: 'Colleagues with approved leave today. Empty on weekends and public holidays.',
  },
  statusFilter: {
    text: 'Show requests that contain at least one day with these statuses.',
    rules: [
      'Pending Approval — waiting for the approver',
      'Scheduled — approved, still in the future (can be cancelled)',
      'Taken — approved and already passed (cannot be cancelled)',
      'Rejected / Cancelled — no longer deducted from the balance',
    ],
  },
  dateRange: {
    text: 'Show requests that fall (even partly) between these dates. Defaults to the current leave period.',
  },
  listBalance: {
    text: 'The employee’s available balance for that leave type right now, after pending and scheduled days are deducted.',
  },
  leaveDetails: {
    text: 'Each day of the request has its own status. Tick days to act on only some of them.',
    example: 'Approve Mon–Wed and reject Thu–Fri; or cancel just the last day if you are coming back early.',
  },
  comments: {
    text: 'Notes between the employee and approver. Approvals, rejections and cancellations are recorded here automatically with who and when.',
  },

  // ----- Entitlements -----
  addTo: {
    text: 'Add the entitlement for one employee, or for everyone in a department and/or location at once.',
  },
  entitlementPeriod: {
    text: 'The leave period (leave year) the days are valid for. Unused days do not automatically carry over.',
  },
  entitlementDays: {
    text: 'Number of days to add for this leave type and period. Use 0.5 for half days.',
    rules: ['If the employee already has an entitlement for this type and period, these days are added on top of it.', 'Between 0 and 365 days.'],
    example: 'Existing 20 + 5 → 25 days',
  },

  // ----- Reports -----
  generateFor: {
    text: 'Leave Type — compare every employee for one leave type. Employee — see every leave type for one person.',
  },

  // ----- Configure -----
  leavePeriodStart: {
    text: 'The day your leave year starts. Entitlements and balances reset per leave period.',
    rules: ['Changing it affects all balances — existing entitlements belong to the old periods.'],
    example: '1 January → leave year runs 01 Jan – 31 Dec',
  },
  leaveTypeName: {
    text: 'Name employees will see when applying. Must be unique.',
    example: 'Annual Leave, Study Leave',
  },
  situational: {
    text: 'Turn on for leave that only applies to some employees (e.g. Maternity). Situational types only appear for employees who have an entitlement for them.',
  },
  leaveTypeColor: {
    text: 'Colour used for this leave type in lists, balances and reports, so it is easy to spot.',
  },
  leaveTypeActive: {
    text: 'Inactive types can no longer be applied for, but existing leave and balances are kept. Use this instead of deleting a type that has been used.',
  },
  workWeek: {
    text: 'Which weekdays are working days. Non-working days are never deducted; half days deduct at most 0.5.',
    example: 'Saturday and Sunday = Non-working Day',
  },
  holidayName: {
    text: 'Public holiday name shown in the leave breakdown.',
    example: 'Democracy Day',
  },
  holidayDate: {
    text: 'Date of the holiday. Leave on this date is not deducted (half-day holidays deduct at most 0.5).',
  },
  holidayLength: {
    text: 'Full Day — no leave deducted. Half Day — the other half of the day is still a working day.',
  },
  holidayRecurring: {
    text: 'Tick for holidays on the same date every year (e.g. 1 October). Leave unticked for moveable holidays like Eid or Easter.',
  },
} satisfies Record<string, FieldHelp>;
