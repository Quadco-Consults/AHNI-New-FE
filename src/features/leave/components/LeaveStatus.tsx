'use client';

import { cn } from '@/lib/utils';
import { STATUS_LABEL, formatDays, requestStatusSummary } from '../lib/leaveEngine';
import type { LeaveDisplayStatus, LeaveRequest, LeaveType } from '../types';

export const STATUS_STYLE: Record<LeaveDisplayStatus, string> = {
  pending: 'bg-amber-50 text-amber-500',
  scheduled: 'bg-blue-50 text-blue-500',
  taken: 'bg-green-50 text-green-500',
  rejected: 'bg-red-50 text-red-500',
  cancelled: 'bg-gray-50 text-gray-500',
};

export function LeaveStatusBadge({
  status,
  days,
  className,
}: {
  status: LeaveDisplayStatus;
  days?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap p-1 rounded-lg text-xs font-medium',
        STATUS_STYLE[status],
        className
      )}
    >
      {STATUS_LABEL[status]}
      {days !== undefined && <span className="ml-1 tabular-nums opacity-80">({formatDays(days)})</span>}
    </span>
  );
}

/** OrangeHRM-style multi-status, e.g. "Scheduled (2.00)  Rejected (1.00)". */
export function RequestStatusSummary({ request, className }: { request: LeaveRequest; className?: string }) {
  const summary = requestStatusSummary(request);
  if (summary.length === 0) return <LeaveStatusBadge status="cancelled" className={className} />;
  const showDays = summary.length > 1;
  return (
    <div className={cn('flex flex-wrap gap-1', className)}>
      {summary.map(s => (
        <LeaveStatusBadge key={s.status} status={s.status} days={showDays ? s.days : undefined} />
      ))}
    </div>
  );
}

export function LeaveTypeLabel({ type, className }: { type?: LeaveType; className?: string }) {
  if (!type) return <span className={className}>—</span>;
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: type.color }} />
      <span className={type.isActive ? '' : 'text-gray-400'}>{type.name}</span>
    </span>
  );
}
