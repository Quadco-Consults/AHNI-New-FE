/**
 * ⓘ field help — Other dashboard pages (users, authorization, modules, adhoc requisition, support, performance, account…).
 *
 * Keys are the react-hook-form field `name` used by FormInput / FormSelect / FormTextArea /
 * FormRadio / FormCombobox / FormMultiSelect / FormCheckBox. Array fields use `*` for the index
 * (e.g. `items.*.quantity`). Only add a key if the name means the same thing in every form of
 * this module; otherwise pass an explicit `info` prop in that form instead.
 *
 * Content rules: say what to enter and the rule the system applies (from validation/options).
 * Never invent policy (limits, thresholds) — mark anything needing policy sign-off with
 * // TODO(policy).
 *
 * NOTE: '/dashboard' is the fallback for every dashboard route without its own map (this
 * includes /dashboard/leave and /dashboard/time-management), so keep keys specific.
 * Names deliberately NOT mapped: `department` (user's department vs support-ticket department),
 * `email`, `name`, `title`, `description`, `priority`, `status`, `date`.
 */

import type { FieldHelp } from '@/components/ui/info-tip';

export const generalHelp: Record<string, FieldHelp> = {
  // ----- Users (create / edit) -----
  user_type: {
    text: 'The kind of person this account is for.',
    rules: [
      'AHNI Staff, Adhoc Staff, Consultant, Facilitator, Vendor or Admin',
      'Adhoc Staff, Consultant and Vendor accounts also get bank and payment details on the edit screen',
    ],
  },
  roles: {
    text: 'Roles are named sets of permissions. The user can do everything allowed by each role you select.',
    rules: ['Select one or more', 'Change what a role allows under Authorization (assign permissions to the role)'],
  },
  mobile_number: {
    text: 'The user’s main phone number.',
    rules: ['Required'],
    example: '+234 803 123 4567',
  },
  position: {
    text: 'The user’s job position, chosen from the positions set up in Modules → Config.',
  },
  location: {
    text: 'The office or state where the user is based, chosen from the configured locations.',
  },
  branch_name: {
    text: 'The bank branch where the account is held.',
    example: 'Wuse II, Abuja',
  },
  account_number: {
    text: 'The account payments should go into. Nigerian bank accounts use a 10-digit NUBAN.',
    example: '0123456789',
  },
  sort_code: {
    text: 'The bank branch sort code, if known. Optional.',
  },
  // TODO(policy): confirm whether this is a monthly salary, a daily rate, or depends on Payment Frequency.
  proposed_salary: {
    text: 'The agreed pay or rate for this person, read together with Payment Frequency.',
    example: '15000 (with Payment Frequency = Daily)',
  },
  payment_frequency: {
    text: 'How often this person is paid the Proposed Salary/Rate.',
    rules: ['Daily, Weekly, Monthly or Per Project'],
  },

  bank_name: {
    text: 'The bank where the account is held. Write the full bank name.',
    example: 'Access Bank, First Bank of Nigeria',
  },

  // ----- My account: change password -----
  old_password: {
    text: 'Your current password, to confirm it is you.',
    rules: ['Required'],
  },
  new_password: {
    text: 'The password you will use to sign in from now on.',
    rules: ['Required', 'Must match Confirm Password'],
  },
  confirm_password: {
    text: 'Type the new password again to make sure there are no typing mistakes.',
    rules: ['Required', 'Must match the new password exactly'],
  },

  // ----- Approvals -----
  comment: {
    text: 'Your note on this item, for example the reason for your decision or what needs to change.',
  },

  // ----- Support ticket / memos -----
  subject: {
    text: 'A short line that sums up what this is about.',
  },

  // ----- Support ticket -----
  issue_description: {
    text: 'Describe the problem: what you were doing, what happened, and any error message you saw.',
    rules: ['Required'],
    example: 'Clicking “Submit” on a leave request shows “Network error”. Started this morning, Chrome on Windows.',
  },
};

/** Help passed explicitly with `info={generalFormHelp.x}` (raw labels, unmapped routes, or names that clash). */
export const generalFormHelp = {
  // ----- Change password (/auth — not route-mapped) -----
  newPassword: {
    text: 'The password you will use to sign in from now on.',
    rules: [
      'At least 8 characters',
      'At least 1 capital letter and 1 number',
      'At least 1 special character from: @ $ ! % * ? &',
    ],
  },

  // ----- Adhoc staff requisition -----
  numberOfPositions: {
    text: 'How many people you need to hire for this same role.',
    rules: ['Required', 'At least 1'],
  },
  // TODO(policy): confirm what each priority level means for HR turnaround time.
  requisitionPriority: {
    text: 'How urgently the role needs to be filled.',
    rules: ['Low, Medium, High or Urgent'],
  },
  proposedMonthlySalary: {
    text: 'The monthly pay you propose for this role, in the currency selected.',
    rules: ['Required', 'Cannot be negative'],
    example: '350000 (₦350,000 per month)',
  },
  fco: {
    text: 'The Funding/Cost Object (FCO) code the cost of this hire will be charged to.',
    rules: ['Required', 'Search by FCO name or code'],
  },
  budgetLine: {
    text: 'The budget line within the project budget that will pay for this hire.',
    rules: ['Required'],
  },
  totalBudget: {
    text: 'The total amount set aside for this requisition, if you know it.',
    rules: ['Optional'],
  },
  businessJustification: {
    text: 'Why the role is needed now and what will happen if it is not filled.',
    rules: ['Required'],
    example: 'Two additional data clerks needed for the Q3 HIV testing campaign in 12 Kano facilities.',
  },
  urgencyReason: {
    text: 'Why the role must be filled quickly. Most useful when Priority is High or Urgent.',
    rules: ['Optional'],
  },
  reviewer: {
    text: 'First person in the approval chain. They review the requisition before it goes to the Authorizer.',
    rules: ['Required', 'Order: Reviewer → Authorizer → Final Approver'],
  },
  authorizer: {
    text: 'Second person in the approval chain. They authorize after the Reviewer has reviewed.',
    rules: ['Required'],
  },
  finalApprover: {
    text: 'Last person in the approval chain. Once they approve, the requisition can be turned into a job advert.',
    rules: ['Required'],
  },
  rejectionReason: {
    text: 'Why you are rejecting the requisition.',
    rules: ['Required only when you click Reject'],
  },

  // ----- Performance (KPIs / objectives / assessments) -----
  kpiTargetValue: {
    text: 'The score or figure an employee should reach on this KPI, measured on the rating scale or in the Unit below.',
    example: '4.5 (on a 1–5 scale) or 95 with Unit = %',
  },
  objectiveLevel: {
    text: 'Who the objective belongs to.',
    rules: ['Individual — one employee', 'Team — a team', 'Department — a whole department', 'Organization — all of AHNI'],
  },
  assessmentPeriod: {
    text: 'The period of work being assessed (the start and end of the review cycle).',
    rules: ['Required'],
  },
  reviewDueDate: {
    text: 'The date by which evaluators should complete their reviews. This is different from the assessment period.',
    rules: ['Required'],
  },

  // ----- Notification preferences -----
  digestFrequency: {
    text: 'How often your notifications are sent to you as a summary.',
    rules: ['Instant, Hourly, Daily, Weekly or Never'],
  },
  quietHours: {
    text: 'A daily time window when you do not want to be alerted. When switched on, set the start and end time.',
  },
} satisfies Record<string, FieldHelp>;
