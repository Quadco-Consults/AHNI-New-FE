/**
 * ⓘ help text for the Time Management (timesheet) module.
 */

import type { FieldHelp } from '@/components/ui/info-tip';

export const timesheetHelp = {
  // ----- Entries table -----
  project: {
    text: 'The project the work was for. Only active projects are listed.',
  },
  activity: {
    text: 'Pick the activity from the project’s list. If what you did is not listed, choose “+ Custom activity…” and type it.',
    rules: ['The list comes from Project Activities (set up by admins).', 'Custom activities apply to this entry only.'],
  },
  date: {
    text: 'The day you did the work. Only days in this timesheet’s week can be picked; weekends and holidays are blocked.',
  },
  hours: {
    text: 'Hours worked on this activity that day, in decimals.',
    rules: ['Must be more than 0', 'A single day cannot add up to more than 24 hours'],
    example: '7.5 = 7 hours 30 minutes; 0.25 = 15 minutes',
  },
  description: {
    text: 'Optional note on what you did — helps your approver and project reporting.',
    example: 'Data cleaning for Q3 DHIS2 report',
  },
  entries: {
    text: 'Add one row per project/activity per day. Save before submitting; changes are not kept until you click Save.',
  },
  weeklySummary: {
    text: 'Your entries totalled by project/activity for each day of the week. Greyed days are weekends or holidays.',
  },
  approver: {
    text: 'Who approves this timesheet. Leave on Default to send it to your supervisor.',
  },
  approvalWorkflow: {
    text: 'Save, then Submit for Approval. Once submitted the timesheet is read-only; if it is rejected you can edit it and resubmit.',
  },
  period: {
    text: 'Timesheets are weekly (Monday–Sunday). Use the arrows to open another week’s timesheet.',
  },
  statusFilter: {
    text: 'Draft — not yet submitted. Submitted — waiting for approval. Approved — locked. Rejected — needs changes, then resubmit.',
  },

  // ----- Project Activities (config) -----
  projectName: {
    text: 'Project name shown in the Project dropdown on timesheets. Must be unique.',
  },
  projectCode: {
    text: 'Short unique code for the project, used in reports. Saved in capitals.',
    example: 'HIV-005',
  },
  projectDescription: {
    text: 'Optional description to help staff pick the right project.',
  },
  projectActive: {
    text: 'Inactive projects disappear from new timesheet entries; existing entries are kept.',
  },
  activityName: {
    text: 'An activity staff can log time against on this project. Must be unique within the project.',
    example: 'Data Collection, Supportive Supervision, Report Writing',
  },
  activityDescription: {
    text: 'Optional explanation of what counts as this activity.',
  },
  activityStatus: {
    text: 'Inactive activities are hidden from new entries. Activities with time logged cannot be deleted — deactivate them instead.',
  },
  hoursLogged: {
    text: 'Total hours recorded against this activity across all timesheets.',
  },
} satisfies Record<string, FieldHelp>;
