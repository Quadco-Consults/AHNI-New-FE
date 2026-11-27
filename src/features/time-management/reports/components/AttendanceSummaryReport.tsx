/**
 * Attendance Summary Report Component
 * Summary of employee attendance based on timesheet submissions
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
import { CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import type { Timesheet } from '../../shared/types';
import { format } from 'date-fns';

interface AttendanceSummaryReportProps {
  timesheets: Timesheet[];
}

interface EmployeeAttendance {
  employeeId: string;
  employeeName: string;
  totalTimesheets: number;
  submitted: number;
  approved: number;
  rejected: number;
  draft: number;
  totalHours: number;
  avgHours: number;
  onTimeSubmissions: number;
  lateSubmissions: number;
  submissionRate: number;
  approvalRate: number;
}

export function AttendanceSummaryReport({ timesheets }: AttendanceSummaryReportProps) {
  // Group timesheets by employee
  const employeeMap = timesheets.reduce((acc, ts) => {
    const employeeId = ts.employeeId;
    const employeeName = ts.employeeName || 'Unknown';

    if (!acc[employeeId]) {
      acc[employeeId] = {
        employeeId,
        employeeName,
        totalTimesheets: 0,
        submitted: 0,
        approved: 0,
        rejected: 0,
        draft: 0,
        totalHours: 0,
        avgHours: 0,
        onTimeSubmissions: 0,
        lateSubmissions: 0,
        submissionRate: 0,
        approvalRate: 0,
      };
    }

    const employee = acc[employeeId];
    employee.totalTimesheets += 1;
    employee.totalHours += ts.totalHours;

    // Count by status
    if (ts.status === 'draft') employee.draft += 1;
    else if (ts.status === 'submitted') employee.submitted += 1;
    else if (ts.status === 'approved') employee.approved += 1;
    else if (ts.status === 'rejected') employee.rejected += 1;

    // Simplified late submission logic (in production, would check against deadline)
    if (ts.submittedAt) {
      employee.onTimeSubmissions += 1;
    }

    return acc;
  }, {} as Record<string, EmployeeAttendance>);

  // Calculate rates
  Object.values(employeeMap).forEach(employee => {
    employee.avgHours = employee.totalTimesheets > 0
      ? employee.totalHours / employee.totalTimesheets
      : 0;

    const submittedCount = employee.submitted + employee.approved + employee.rejected;
    employee.submissionRate = employee.totalTimesheets > 0
      ? (submittedCount / employee.totalTimesheets) * 100
      : 0;

    employee.approvalRate = submittedCount > 0
      ? (employee.approved / submittedCount) * 100
      : 0;
  });

  const employees = Object.values(employeeMap).sort((a, b) =>
    a.employeeName.localeCompare(b.employeeName)
  );

  // Overall statistics
  const totalEmployees = employees.length;
  const overallHours = employees.reduce((sum, e) => sum + e.totalHours, 0);
  const avgSubmissionRate = employees.length > 0
    ? employees.reduce((sum, e) => sum + e.submissionRate, 0) / employees.length
    : 0;
  const avgApprovalRate = employees.length > 0
    ? employees.reduce((sum, e) => sum + e.approvalRate, 0) / employees.length
    : 0;

  if (employees.length === 0) {
    return (
      <Card className="p-8">
        <div className="text-center text-gray-500">
          No attendance data available
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Report Header */}
      <Card className="p-6 bg-gradient-to-r from-purple-50 to-pink-50">
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Attendance Summary Report
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Generated on {format(new Date(), 'MMMM dd, yyyy')}
        </p>
      </Card>

      {/* Overall Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <CheckCircle className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600 uppercase tracking-wide">Employees</p>
              <p className="text-2xl font-bold text-gray-900">{totalEmployees}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-50 rounded-lg">
              <Clock className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600 uppercase tracking-wide">Total Hours</p>
              <p className="text-2xl font-bold text-green-900">{overallHours.toFixed(0)}h</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-50 rounded-lg">
              <CheckCircle className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600 uppercase tracking-wide">Submission Rate</p>
              <p className="text-2xl font-bold text-purple-900">{avgSubmissionRate.toFixed(0)}%</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-50 rounded-lg">
              <CheckCircle className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600 uppercase tracking-wide">Approval Rate</p>
              <p className="text-2xl font-bold text-amber-900">{avgApprovalRate.toFixed(0)}%</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Employee Attendance Table */}
      <Card>
        <div className="p-6 border-b">
          <h3 className="text-base font-semibold text-gray-900">Employee Attendance Details</h3>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead className="text-center">Timesheets</TableHead>
              <TableHead className="text-center">Approved</TableHead>
              <TableHead className="text-center">Submitted</TableHead>
              <TableHead className="text-center">Rejected</TableHead>
              <TableHead className="text-center">Draft</TableHead>
              <TableHead className="text-right">Total Hours</TableHead>
              <TableHead className="text-right">Avg Hours</TableHead>
              <TableHead className="text-right">Submission %</TableHead>
              <TableHead className="text-right">Approval %</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {employees.map((employee) => (
              <TableRow key={employee.employeeId}>
                <TableCell className="font-medium">{employee.employeeName}</TableCell>
                <TableCell className="text-center">{employee.totalTimesheets}</TableCell>
                <TableCell className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    {employee.approved > 0 && (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    )}
                    <span className="text-green-900">{employee.approved}</span>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    {employee.submitted > 0 && (
                      <Clock className="h-4 w-4 text-blue-600" />
                    )}
                    <span className="text-blue-900">{employee.submitted}</span>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    {employee.rejected > 0 && (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    <span className="text-gray-900">{employee.rejected}</span>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    {employee.draft > 0 && (
                      <AlertCircle className="h-4 w-4 text-gray-600" />
                    )}
                    <span className="text-gray-900">{employee.draft}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {employee.totalHours.toFixed(1)}h
                </TableCell>
                <TableCell className="text-right text-gray-600">
                  {employee.avgHours.toFixed(1)}h
                </TableCell>
                <TableCell className="text-right">
                  <span className={`font-semibold ${
                    employee.submissionRate >= 90 ? 'text-green-600' :
                    employee.submissionRate >= 70 ? 'text-blue-600' :
                    employee.submissionRate >= 50 ? 'text-amber-600' :
                    'text-red-600'
                  }`}>
                    {employee.submissionRate.toFixed(0)}%
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <span className={`font-semibold ${
                    employee.approvalRate >= 90 ? 'text-green-600' :
                    employee.approvalRate >= 70 ? 'text-blue-600' :
                    employee.approvalRate >= 50 ? 'text-amber-600' :
                    'text-red-600'
                  }`}>
                    {employee.approvalRate.toFixed(0)}%
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Legend */}
      <Card className="p-4 bg-gray-50">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <span className="text-gray-700">Approved</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-blue-600" />
            <span className="text-gray-700">Pending Approval</span>
          </div>
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-gray-600" />
            <span className="text-gray-700">Draft</span>
          </div>
          <div className="flex items-center gap-2">
            <XCircle className="h-4 w-4 text-red-600" />
            <span className="text-gray-700">Rejected</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
