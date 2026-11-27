/**
 * Employee Timesheet Report Component
 * Detailed timesheet report for a specific employee
 */

'use client';

import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { formatTimesheetPeriod } from '../../shared/utils/timesheetUtils';
import type { Timesheet } from '../../shared/types';
import { format, parseISO } from 'date-fns';

interface EmployeeTimesheetReportProps {
  timesheets: Timesheet[];
  employeeName?: string;
}

export function EmployeeTimesheetReport({
  timesheets,
  employeeName,
}: EmployeeTimesheetReportProps) {
  // Calculate summary statistics
  const totalHours = timesheets.reduce((sum, ts) => sum + ts.totalHours, 0);
  const avgHours = timesheets.length > 0 ? totalHours / timesheets.length : 0;
  const totalEntries = timesheets.reduce((sum, ts) => sum + ts.entries.length, 0);

  const statusBreakdown = {
    draft: timesheets.filter(ts => ts.status === 'draft').length,
    submitted: timesheets.filter(ts => ts.status === 'submitted').length,
    approved: timesheets.filter(ts => ts.status === 'approved').length,
    rejected: timesheets.filter(ts => ts.status === 'rejected').length,
  };

  if (timesheets.length === 0) {
    return (
      <Card className="p-8">
        <div className="text-center text-gray-500">
          No timesheet data available for this employee
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Report Header */}
      <Card className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50">
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Employee Timesheet Report
        </h2>
        {employeeName && (
          <p className="text-sm text-gray-600">Employee: {employeeName}</p>
        )}
        <p className="text-xs text-gray-500 mt-1">
          Generated on {format(new Date(), 'MMMM dd, yyyy')}
        </p>
      </Card>

      {/* Summary Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">
            Total Timesheets
          </p>
          <p className="text-2xl font-bold text-gray-900">{timesheets.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">
            Total Hours
          </p>
          <p className="text-2xl font-bold text-blue-600">{totalHours.toFixed(1)}h</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">
            Average Hours
          </p>
          <p className="text-2xl font-bold text-green-600">{avgHours.toFixed(1)}h</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">
            Total Entries
          </p>
          <p className="text-2xl font-bold text-purple-600">{totalEntries}</p>
        </Card>
      </div>

      {/* Status Breakdown */}
      <Card className="p-6">
        <h3 className="text-base font-semibold text-gray-900 mb-4">Status Breakdown</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-600 mb-1">Draft</p>
            <p className="text-xl font-bold text-gray-900">{statusBreakdown.draft}</p>
          </div>
          <div className="text-center p-3 bg-blue-50 rounded-lg">
            <p className="text-xs text-blue-600 mb-1">Submitted</p>
            <p className="text-xl font-bold text-blue-900">{statusBreakdown.submitted}</p>
          </div>
          <div className="text-center p-3 bg-green-50 rounded-lg">
            <p className="text-xs text-green-600 mb-1">Approved</p>
            <p className="text-xl font-bold text-green-900">{statusBreakdown.approved}</p>
          </div>
          <div className="text-center p-3 bg-red-50 rounded-lg">
            <p className="text-xs text-red-600 mb-1">Rejected</p>
            <p className="text-xl font-bold text-red-900">{statusBreakdown.rejected}</p>
          </div>
        </div>
      </Card>

      {/* Timesheet Details Table */}
      <Card>
        <div className="p-6 border-b">
          <h3 className="text-base font-semibold text-gray-900">Timesheet Details</h3>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              {!employeeName && <TableHead>Employee</TableHead>}
              <TableHead>Period</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Hours</TableHead>
              <TableHead className="text-right">Entries</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Approved By</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {timesheets.map((timesheet) => (
              <TableRow key={timesheet.id}>
                {!employeeName && (
                  <TableCell className="font-medium">{timesheet.employeeName}</TableCell>
                )}
                <TableCell className="font-medium">
                  {formatTimesheetPeriod(timesheet.startDate, timesheet.endDate)}
                </TableCell>
                <TableCell className="capitalize text-sm text-gray-600">
                  {timesheet.periodType}
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {timesheet.totalHours.toFixed(2)}h
                </TableCell>
                <TableCell className="text-right text-gray-600">
                  {timesheet.entries.length}
                </TableCell>
                <TableCell>
                  <StatusBadge status={timesheet.status} />
                </TableCell>
                <TableCell className="text-sm text-gray-600">
                  {timesheet.submittedAt
                    ? format(parseISO(timesheet.submittedAt), 'MMM dd, yyyy')
                    : '-'}
                </TableCell>
                <TableCell className="text-sm text-gray-600">
                  {timesheet.approvedBy || '-'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Project Breakdown */}
      <Card className="p-6">
        <h3 className="text-base font-semibold text-gray-900 mb-4">Time by Project</h3>
        {(() => {
          const allEntries = timesheets.flatMap(ts => ts.entries);
          const projectHours = allEntries.reduce((acc, entry) => {
            const project = entry.projectName || 'Unknown';
            acc[project] = (acc[project] || 0) + (entry.duration || 0);
            return acc;
          }, {} as Record<string, number>);

          const projectData = Object.entries(projectHours)
            .map(([name, hours]) => ({ name, hours }))
            .sort((a, b) => b.hours - a.hours);

          return (
            <div className="space-y-3">
              {projectData.map((project, index) => {
                const percentage = (project.hours / totalHours) * 100;
                return (
                  <div key={index}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-700">{project.name}</span>
                      <span className="text-sm font-semibold text-gray-900">
                        {project.hours.toFixed(2)}h ({percentage.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </Card>
    </div>
  );
}
