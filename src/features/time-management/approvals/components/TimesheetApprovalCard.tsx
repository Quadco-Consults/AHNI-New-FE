/**
 * Timesheet Approval Card Component
 * Compact card view for quick timesheet approval/rejection
 */

'use client';

import { useState } from 'react';
import { CheckCircle, XCircle, Eye, Calendar, Clock, FileText } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatTimesheetPeriod } from '../../shared/utils/timesheetUtils';
import type { Timesheet } from '../../shared/types';
import { toast } from 'sonner';

interface TimesheetApprovalCardProps {
  timesheet: Timesheet;
  onApprove?: (timesheetId: string) => void;
  onReject?: (timesheetId: string, reason: string) => void;
  onView?: (timesheetId: string) => void;
}

export function TimesheetApprovalCard({
  timesheet,
  onApprove,
  onReject,
  onView,
}: TimesheetApprovalCardProps) {
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionComment, setRejectionComment] = useState('');

  const handleApprove = () => {
    if (onApprove) {
      onApprove(timesheet.id);
    } else {
      toast.success(`Timesheet approved for ${timesheet.employeeName}`);
    }
  };

  const handleRejectConfirm = () => {
    if (!rejectionComment.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    if (onReject) {
      onReject(timesheet.id, rejectionComment);
    } else {
      toast.success(`Timesheet rejected for ${timesheet.employeeName}`);
    }

    setRejectionComment('');
    setShowRejectDialog(false);
  };

  const handleView = () => {
    if (onView) {
      onView(timesheet.id);
    }
  };

  return (
    <>
      <Card className="p-5 hover:shadow-md transition-shadow">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-gray-900">
              {timesheet.employeeName}
            </h3>
            <p className="text-sm text-gray-600 mt-0.5">
              {formatTimesheetPeriod(timesheet.startDate, timesheet.endDate)}
            </p>
          </div>
          <span className="text-xs text-gray-500 capitalize px-2 py-1 bg-gray-100 rounded">
            {timesheet.periodType}
          </span>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-4 pb-4 border-b">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-gray-600 mb-1">
              <Clock className="h-3.5 w-3.5" />
              Total Hours
            </div>
            <p className="text-lg font-bold text-gray-900">
              {timesheet.totalHours.toFixed(2)}h
            </p>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-xs text-gray-600 mb-1">
              <FileText className="h-3.5 w-3.5" />
              Entries
            </div>
            <p className="text-lg font-bold text-gray-900">
              {timesheet.entries.length}
            </p>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-xs text-gray-600 mb-1">
              <Calendar className="h-3.5 w-3.5" />
              Submitted
            </div>
            <p className="text-xs font-medium text-gray-900">
              {timesheet.submittedAt
                ? new Date(timesheet.submittedAt).toLocaleDateString()
                : '-'}
            </p>
          </div>
        </div>

        {/* Entry Summary */}
        {timesheet.entries.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-gray-600 uppercase tracking-wide mb-2">
              Top Projects
            </p>
            <div className="space-y-1">
              {Array.from(new Set(timesheet.entries.map(e => e.projectName)))
                .slice(0, 3)
                .map((projectName, index) => {
                  const projectHours = timesheet.entries
                    .filter(e => e.projectName === projectName)
                    .reduce((sum, e) => sum + (e.duration || 0), 0);

                  return (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <span className="text-gray-700 truncate">{projectName}</span>
                      <span className="text-gray-600 font-medium ml-2">
                        {projectHours.toFixed(2)}h
                      </span>
                    </div>
                  );
                })}
              {timesheet.entries.length > 3 && (
                <p className="text-xs text-gray-500 italic">
                  +{Array.from(new Set(timesheet.entries.map(e => e.projectName))).length - 3} more projects
                </p>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={handleView}
          >
            <Eye className="h-3.5 w-3.5 mr-1.5" />
            Review
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowRejectDialog(true)}
          >
            <XCircle className="h-3.5 w-3.5 mr-1.5" />
            Reject
          </Button>
          <Button
            size="sm"
            onClick={handleApprove}
          >
            <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
            Approve
          </Button>
        </div>
      </Card>

      {/* Reject Dialog */}
      <Dialog
        open={showRejectDialog}
        onOpenChange={(o) => {
          setShowRejectDialog(o);
          if (!o) setRejectionComment('');
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Timesheet</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting {timesheet.employeeName}&apos;s timesheet. This will be sent to the employee.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Enter rejection reason..."
              value={rejectionComment}
              onChange={(e) => setRejectionComment(e.target.value)}
              rows={4}
              className="w-full"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowRejectDialog(false);
                setRejectionComment('');
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleRejectConfirm} className="bg-red-600 hover:bg-red-700">
              <XCircle className="h-4 w-4 mr-2" />
              Reject Timesheet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
