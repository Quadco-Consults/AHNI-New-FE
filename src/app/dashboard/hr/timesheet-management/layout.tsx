'use client';

import LegacyRedirect from '@/components/redirects/LegacyRedirect';

// The old timesheet screens were replaced by /dashboard/time-management.
export default function OldTimesheetLayout() {
  return (
    <LegacyRedirect
      fallback="/dashboard/time-management"
      map={[
        [/\/approvals/, '/dashboard/time-management/approvals'],
        [/\/reports/, '/dashboard/time-management/reports'],
      ]}
    />
  );
}
