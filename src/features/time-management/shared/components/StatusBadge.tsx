/**
 * Status Badge Component
 * Timesheet status indicator in the AHNI ERP badge style.
 */

import { cn } from '@/lib/utils';
import type { TimesheetStatus } from '../types';

interface StatusBadgeProps {
  status: TimesheetStatus;
  className?: string;
}

const STATUS_LABELS: Record<TimesheetStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  approved: 'Approved',
  rejected: 'Rejected',
};

const STATUS_STYLES: Record<TimesheetStatus, string> = {
  draft: 'bg-gray-50 text-gray-500',
  submitted: 'bg-blue-50 text-blue-500',
  approved: 'bg-green-50 text-green-500',
  rejected: 'bg-red-50 text-red-500',
};

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'p-1 rounded-lg text-xs font-medium whitespace-nowrap',
        STATUS_STYLES[status] || 'bg-gray-50 text-gray-500',
        className
      )}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}
