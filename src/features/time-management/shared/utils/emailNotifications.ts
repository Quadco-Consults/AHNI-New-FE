/**
 * Email Notification Utilities
 * Dummy implementation for timesheet workflow notifications
 * In production, these would integrate with backend email service
 */

import type { Timesheet } from '../types';

export interface EmailNotification {
  to: string;
  subject: string;
  body: string;
  type: 'submission' | 'approval' | 'rejection' | 'reminder';
}

/**
 * Send timesheet submission notification to supervisor
 */
export function sendSubmissionNotification(timesheet: Timesheet): EmailNotification {
  const notification: EmailNotification = {
    to: timesheet.supervisorEmail || 'supervisor@example.com',
    subject: `Timesheet Submitted for Approval - ${timesheet.employeeName}`,
    body: `
Dear Supervisor,

${timesheet.employeeName} has submitted their timesheet for your review.

Period: ${timesheet.startDate} to ${timesheet.endDate}
Total Hours: ${timesheet.totalHours.toFixed(2)} hours
Entries: ${timesheet.entries.length}

Please review and approve at your earliest convenience.

View Timesheet: [Link to timesheet]

Best regards,
AHNi Time Management System
    `.trim(),
    type: 'submission',
  };

  // Dummy: Log to console instead of actually sending
  console.log('[EMAIL] Submission notification:', notification);

  return notification;
}

/**
 * Send approval notification to employee
 */
export function sendApprovalNotification(timesheet: Timesheet): EmailNotification {
  const notification: EmailNotification = {
    to: timesheet.employeeEmail || `${(timesheet.employeeName || 'employee').toLowerCase().replace(' ', '.')}@example.com`,
    subject: `Timesheet Approved - ${timesheet.startDate} to ${timesheet.endDate}`,
    body: `
Dear ${timesheet.employeeName},

Your timesheet has been approved by ${timesheet.approvedBy || 'your supervisor'}.

Period: ${timesheet.startDate} to ${timesheet.endDate}
Total Hours: ${timesheet.totalHours.toFixed(2)} hours
Approved On: ${timesheet.approvedAt ? new Date(timesheet.approvedAt).toLocaleDateString() : 'Today'}

No further action is required.

Best regards,
AHNi Time Management System
    `.trim(),
    type: 'approval',
  };

  // Dummy: Log to console instead of actually sending
  console.log('[EMAIL] Approval notification:', notification);

  return notification;
}

/**
 * Send rejection notification to employee
 */
export function sendRejectionNotification(
  timesheet: Timesheet,
  reason: string
): EmailNotification {
  const notification: EmailNotification = {
    to: timesheet.employeeEmail || `${(timesheet.employeeName || 'employee').toLowerCase().replace(' ', '.')}@example.com`,
    subject: `Timesheet Rejected - Action Required`,
    body: `
Dear ${timesheet.employeeName},

Your timesheet has been rejected by ${timesheet.rejectedBy || 'your supervisor'}.

Period: ${timesheet.startDate} to ${timesheet.endDate}
Rejected On: ${timesheet.rejectedAt ? new Date(timesheet.rejectedAt).toLocaleDateString() : 'Today'}

Reason for Rejection:
${reason}

Please make the necessary corrections and resubmit your timesheet.

View Timesheet: [Link to timesheet]

Best regards,
AHNi Time Management System
    `.trim(),
    type: 'rejection',
  };

  // Dummy: Log to console instead of actually sending
  console.log('[EMAIL] Rejection notification:', notification);

  return notification;
}

/**
 * Send reminder notification for pending timesheet submission
 */
export function sendReminderNotification(
  employeeName: string,
  employeeEmail: string,
  periodStart: string,
  periodEnd: string
): EmailNotification {
  const notification: EmailNotification = {
    to: employeeEmail,
    subject: `Reminder: Submit Your Timesheet for ${periodStart} to ${periodEnd}`,
    body: `
Dear ${employeeName},

This is a friendly reminder to submit your timesheet for the period:
${periodStart} to ${periodEnd}

Please ensure you submit your timesheet before the deadline to avoid any delays in processing.

Submit Timesheet: [Link to timesheet]

Best regards,
AHNi Time Management System
    `.trim(),
    type: 'reminder',
  };

  // Dummy: Log to console instead of actually sending
  console.log('[EMAIL] Reminder notification:', notification);

  return notification;
}

/**
 * Bulk send approval notifications
 */
export function sendBulkApprovalNotifications(timesheets: Timesheet[]): EmailNotification[] {
  const notifications = timesheets.map(timesheet => sendApprovalNotification(timesheet));
  console.log(`[EMAIL] Sent ${notifications.length} bulk approval notifications`);
  return notifications;
}

/**
 * Bulk send rejection notifications
 */
export function sendBulkRejectionNotifications(
  timesheets: Timesheet[],
  reason: string
): EmailNotification[] {
  const notifications = timesheets.map(timesheet => sendRejectionNotification(timesheet, reason));
  console.log(`[EMAIL] Sent ${notifications.length} bulk rejection notifications`);
  return notifications;
}

/**
 * Format email body to HTML (for rich email clients)
 */
export function formatEmailAsHTML(notification: EmailNotification): string {
  const bodyHTML = notification.body
    .split('\n')
    .map(line => `<p>${line}</p>`)
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .header { background-color: #2563eb; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .footer { background-color: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="header">
    <h1>AHNi Time Management</h1>
  </div>
  <div class="content">
    ${bodyHTML}
  </div>
  <div class="footer">
    <p>This is an automated message from AHNi Time Management System. Please do not reply to this email.</p>
  </div>
</body>
</html>
  `.trim();
}
