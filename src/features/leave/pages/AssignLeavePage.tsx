'use client';

import { LeaveApplicationForm } from '../components/LeaveApplicationForm';

export function AssignLeavePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Assign Leave</h1>
        <p className="text-sm text-gray-600 mt-1">
          Record leave on behalf of an employee. Assigned leave is approved immediately.
        </p>
      </div>
      <LeaveApplicationForm mode="assign" />
    </div>
  );
}
