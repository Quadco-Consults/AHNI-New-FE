/**
 * Approval History Timeline Component
 * OrangeHRM-style timeline showing approval workflow history
 */

import { CheckCircle, XCircle, Send, FileText, Clock } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { Timesheet } from '../../shared/types';

interface ApprovalHistoryTimelineProps {
  timesheet: Timesheet;
}

interface TimelineEvent {
  id: string;
  type: 'created' | 'submitted' | 'approved' | 'rejected';
  title: string;
  description: string;
  actor?: string;
  timestamp: string;
  icon: React.ReactNode;
  color: string;
}

export function ApprovalHistoryTimeline({ timesheet }: ApprovalHistoryTimelineProps) {
  // Build timeline events from timesheet data
  const events: TimelineEvent[] = [];

  // Created event
  events.push({
    id: 'created',
    type: 'created',
    title: 'Timesheet Created',
    description: `${timesheet.employeeName} created this timesheet`,
    actor: timesheet.employeeName,
    timestamp: timesheet.createdAt || timesheet.startDate,
    icon: <FileText className="h-4 w-4" />,
    color: 'bg-gray-500',
  });

  // Submitted event
  if (timesheet.submittedAt) {
    events.push({
      id: 'submitted',
      type: 'submitted',
      title: 'Submitted for Approval',
      description: `${timesheet.employeeName} submitted timesheet for review`,
      actor: timesheet.employeeName,
      timestamp: timesheet.submittedAt,
      icon: <Send className="h-4 w-4" />,
      color: 'bg-blue-500',
    });
  }

  // Approved event
  if (timesheet.status === 'approved' && timesheet.approvedAt && timesheet.approvedBy) {
    events.push({
      id: 'approved',
      type: 'approved',
      title: 'Approved',
      description: `${timesheet.approvedBy} approved this timesheet`,
      actor: timesheet.approvedBy,
      timestamp: timesheet.approvedAt,
      icon: <CheckCircle className="h-4 w-4" />,
      color: 'bg-green-500',
    });
  }

  // Rejected event
  if (timesheet.status === 'rejected' && timesheet.rejectedAt && timesheet.rejectedBy) {
    events.push({
      id: 'rejected',
      type: 'rejected',
      title: 'Rejected',
      description: `${timesheet.rejectedBy} rejected this timesheet`,
      actor: timesheet.rejectedBy,
      timestamp: timesheet.rejectedAt,
      icon: <XCircle className="h-4 w-4" />,
      color: 'bg-red-500',
    });
  }

  // Sort by timestamp (most recent first)
  events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  if (events.length === 0) {
    return null;
  }

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Approval History</h3>

      <div className="space-y-6">
        {events.map((event, index) => (
          <div key={event.id} className="relative flex gap-4">
            {/* Timeline line */}
            {index !== events.length - 1 && (
              <div className="absolute left-[15px] top-8 bottom-0 w-0.5 bg-gray-200" />
            )}

            {/* Icon */}
            <div className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full ${event.color} text-white shrink-0`}>
              {event.icon}
            </div>

            {/* Content */}
            <div className="flex-1 pt-0.5">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-gray-900">
                    {event.title}
                  </h4>
                  <p className="text-sm text-gray-600 mt-0.5">
                    {event.description}
                  </p>
                  {event.type === 'rejected' && timesheet.rejectionComment && (
                    <div className="mt-2 p-3 bg-red-50 rounded border border-red-100">
                      <p className="text-xs text-red-600 uppercase tracking-wide mb-1">
                        Reason
                      </p>
                      <p className="text-sm text-red-900">
                        {timesheet.rejectionComment}
                      </p>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500 shrink-0 ml-4">
                  <Clock className="h-3 w-3" />
                  {new Date(event.timestamp).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Current Status Indicator */}
      <div className="mt-6 pt-6 border-t">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Current Status:</span>
          {timesheet.status === 'draft' && (
            <span className="text-sm font-medium text-gray-600">Draft - Not yet submitted</span>
          )}
          {timesheet.status === 'submitted' && (
            <span className="text-sm font-medium text-blue-600 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Pending Approval
            </span>
          )}
          {timesheet.status === 'approved' && (
            <span className="text-sm font-medium text-green-600 flex items-center gap-1.5">
              <CheckCircle className="h-3.5 w-3.5" />
              Approved
            </span>
          )}
          {timesheet.status === 'rejected' && (
            <span className="text-sm font-medium text-red-600 flex items-center gap-1.5">
              <XCircle className="h-3.5 w-3.5" />
              Rejected - Needs Revision
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}
