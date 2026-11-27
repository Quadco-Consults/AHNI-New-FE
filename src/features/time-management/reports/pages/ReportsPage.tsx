/**
 * Timesheet Reports Page
 * Main reports interface with filters and export options
 */

'use client';

import { useState, useMemo } from 'react';
import { FileText, Download, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmployeeTimesheetReport } from '../components/EmployeeTimesheetReport';
import { ProjectTimeReport } from '../components/ProjectTimeReport';
import { AttendanceSummaryReport } from '../components/AttendanceSummaryReport';
import { useTimesheetList } from '../../shared/api/timesheets';
import { exportReport, type ExportFormat } from '../utils/exportHelpers';
import { parseISO } from 'date-fns';

type ReportType = 'employee' | 'project' | 'attendance';
type TimeRange = 'last-month' | 'last-quarter' | 'last-6-months' | 'last-year' | 'all';

export function ReportsPage() {
  const [activeReport, setActiveReport] = useState<ReportType>('employee');
  const [employeeFilter, setEmployeeFilter] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<TimeRange>('last-quarter');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('pdf');

  // Real timesheets this user may see (their own and their team's; everyone's for HR / admins)
  const { data: timesheets = [] } = useTimesheetList();
  const employees = useMemo(() => {
    const seen = new Map<string, string>();
    timesheets.forEach(t => seen.set(t.employeeId, t.employeeName || 'Unknown'));
    return Array.from(seen, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [timesheets]);

  // Filter timesheets based on selections
  const filteredTimesheets = useMemo(() => {
    let filtered = timesheets;

    // Filter by employee
    if (employeeFilter !== 'all') {
      filtered = filtered.filter(ts => ts.employeeId === employeeFilter);
    }

    // Filter by time range
    const now = new Date();
    const cutoffDate = new Date();

    switch (timeRange) {
      case 'last-month':
        cutoffDate.setMonth(now.getMonth() - 1);
        break;
      case 'last-quarter':
        cutoffDate.setMonth(now.getMonth() - 3);
        break;
      case 'last-6-months':
        cutoffDate.setMonth(now.getMonth() - 6);
        break;
      case 'last-year':
        cutoffDate.setFullYear(now.getFullYear() - 1);
        break;
      case 'all':
      default:
        cutoffDate.setFullYear(1970);
        break;
    }

    // Include a timesheet if any part of its period falls inside the range
    filtered = filtered.filter(ts => parseISO(ts.endDate) >= cutoffDate);

    return [...filtered].sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [timesheets, employeeFilter, timeRange]);

  // Get all entries from filtered timesheets
  const allEntries = useMemo(() => {
    return filteredTimesheets.flatMap(ts => ts.entries);
  }, [filteredTimesheets]);

  // Get selected employee name
  const selectedEmployeeName = employeeFilter !== 'all'
    ? employees.find(e => e.id === employeeFilter)?.name
    : undefined;

  const [exporting, setExporting] = useState(false);
  const rangeLabels: Record<TimeRange, string> = {
    'last-month': 'Last month',
    'last-quarter': 'Last quarter',
    'last-6-months': 'Last 6 months',
    'last-year': 'Last year',
    all: 'All time',
  };

  // Export the current tab from the timesheets shown (real API data)
  const handleExport = async (fmt: ExportFormat = exportFormat) => {
    setExporting(true);
    try {
      await exportReport(activeReport, filteredTimesheets, fmt, `timesheet-${activeReport}-report`, {
        employee: selectedEmployeeName,
        period: rangeLabels[timeRange],
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <FileText className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">Timesheet Reports</h1>
          </div>
          <p className="text-sm text-gray-600">
            Generate and export timesheet reports
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => handleExport('pdf')} disabled={exporting}>
            <FileText className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
          <Button onClick={() => handleExport()} disabled={exporting}>
            <Download className="h-4 w-4 mr-2" />
            Export {exportFormat.toUpperCase()}
          </Button>
        </div>
      </div>

      {/* Filters and Export Options */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Filters:</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Employee Filter (applies to every report tab) */}
            {(
              <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="All Employees" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Employees</SelectItem>
                  {employees.map(emp => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* Time Range Filter */}
            <Select value={timeRange} onValueChange={(value) => setTimeRange(value as TimeRange)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="last-month">Last Month</SelectItem>
                <SelectItem value="last-quarter">Last Quarter</SelectItem>
                <SelectItem value="last-6-months">Last 6 Months</SelectItem>
                <SelectItem value="last-year">Last Year</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>

            {/* Export Format */}
            <Select value={exportFormat} onValueChange={(value) => setExportFormat(value as ExportFormat)}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Export format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pdf">PDF</SelectItem>
                <SelectItem value="excel">Excel</SelectItem>
                <SelectItem value="csv">CSV</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(employeeFilter !== 'all' || timeRange !== 'last-quarter') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEmployeeFilter('all');
                setTimeRange('last-quarter');
              }}
              className="text-blue-600 hover:text-blue-700"
            >
              Reset Filters
            </Button>
          )}
        </div>
      </Card>

      {/* Report Tabs */}
      <Tabs value={activeReport} onValueChange={(value) => setActiveReport(value as ReportType)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="employee">Employee Report</TabsTrigger>
          <TabsTrigger value="project">Project Report</TabsTrigger>
          <TabsTrigger value="attendance">Attendance Summary</TabsTrigger>
        </TabsList>

        <TabsContent value="employee" className="mt-6">
          {filteredTimesheets.length === 0 ? (
            <Card className="p-12">
              <div className="text-center">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Data Available</h3>
                <p className="text-sm text-gray-600">
                  No timesheets found for the selected filters.
                </p>
              </div>
            </Card>
          ) : (
            <EmployeeTimesheetReport
              timesheets={filteredTimesheets}
              employeeName={selectedEmployeeName}
            />
          )}
        </TabsContent>

        <TabsContent value="project" className="mt-6">
          {allEntries.length === 0 ? (
            <Card className="p-12">
              <div className="text-center">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Data Available</h3>
                <p className="text-sm text-gray-600">
                  No project data found for the selected filters.
                </p>
              </div>
            </Card>
          ) : (
            <ProjectTimeReport entries={allEntries} />
          )}
        </TabsContent>

        <TabsContent value="attendance" className="mt-6">
          {filteredTimesheets.length === 0 ? (
            <Card className="p-12">
              <div className="text-center">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Data Available</h3>
                <p className="text-sm text-gray-600">
                  No attendance data found for the selected filters.
                </p>
              </div>
            </Card>
          ) : (
            <AttendanceSummaryReport timesheets={filteredTimesheets} />
          )}
        </TabsContent>
      </Tabs>

      {/* Report Info */}
      <Card className="p-4 bg-blue-50 border-blue-200">
        <div className="flex items-start gap-3">
          <FileText className="h-5 w-5 text-blue-600 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-blue-900 mb-1">Report Information</p>
            <p className="text-xs text-blue-700">
              This report is generated from {filteredTimesheets.length} timesheet(s) containing{' '}
              {allEntries.length} time entries. Export options include PDF, Excel, and CSV formats.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
