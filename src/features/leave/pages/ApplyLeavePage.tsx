'use client';

import { LeaveApplicationForm } from '../components/LeaveApplicationForm';

export function ApplyLeavePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Apply Leave</h1>
        <p className="text-sm text-gray-600 mt-1">
          Working days are counted against the work week and public holidays. Your request goes to your supervisor for approval.
        </p>
      </div>
      <LeaveApplicationForm mode="apply" />
    </div>
  );
}
