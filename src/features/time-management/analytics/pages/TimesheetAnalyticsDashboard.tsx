/**
 * Timesheet Analytics Dashboard
 * OrangeHRM-style analytics and visualizations for timesheet data
 */

'use client';

import { useState, useMemo } from 'react';
import { BarChart3, Download, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TimeDistributionChart } from '../components/TimeDistributionChart';
import { TrendChart } from '../components/TrendChart';
import { UtilizationMetrics } from '../components/UtilizationMetrics';
import { useTimesheetList } from '../../shared/api/timesheets';
import { parseISO } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { exportAnalytics, type ExportFormat } from '../../reports/utils/exportHelpers';

type TimeRange = 'last-4-weeks' | 'last-8-weeks' | 'last-12-weeks' | 'all';
type ChartType = 'line' | 'area';

export function TimesheetAnalyticsDashboard() {
  const [employeeFilter, setEmployeeFilter] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<TimeRange>('last-8-weeks');
  const [trendChartType, setTrendChartType] = useState<ChartType>('area');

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
      case 'last-4-weeks':
        cutoffDate.setDate(now.getDate() - 28);
        break;
      case 'last-8-weeks':
        cutoffDate.setDate(now.getDate() - 56);
        break;
      case 'last-12-weeks':
        cutoffDate.setDate(now.getDate() - 84);
        break;
      case 'all':
      default:
        cutoffDate.setFullYear(1970); // No filtering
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

  // Export the analytics figures (AHNI-branded PDF, or Excel / CSV)
  const [exporting, setExporting] = useState(false);
  const handleExport = async (fmt: ExportFormat) => {
    const rangeLabels: Record<TimeRange, string> = {
      'last-4-weeks': 'Last 4 weeks',
      'last-8-weeks': 'Last 8 weeks',
      'last-12-weeks': 'Last 12 weeks',
      all: 'All time',
    };
    setExporting(true);
    try {
      await exportAnalytics(
        filteredTimesheets,
        fmt,
        {
          employee: employeeFilter === 'all' ? undefined : employees.find(e => e.id === employeeFilter)?.name,
          period: rangeLabels[timeRange],
        },
        40
      );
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
            <BarChart3 className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">Timesheet Analytics</h1>
          </div>
          <p className="text-sm text-gray-600">
            Visualizations and insights from timesheet data
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" disabled={exporting}>
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleExport('pdf')}>PDF</DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleExport('excel')}>Excel</DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleExport('csv')}>CSV</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Filters:</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Employee Filter */}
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

            {/* Time Range Filter */}
            <Select value={timeRange} onValueChange={(value) => setTimeRange(value as TimeRange)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="last-4-weeks">Last 4 Weeks</SelectItem>
                <SelectItem value="last-8-weeks">Last 8 Weeks</SelectItem>
                <SelectItem value="last-12-weeks">Last 12 Weeks</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>

            {/* Chart Type Toggle */}
            <Select value={trendChartType} onValueChange={(value) => setTrendChartType(value as ChartType)}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Chart type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="area">Area Chart</SelectItem>
                <SelectItem value="line">Line Chart</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {employeeFilter !== 'all' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEmployeeFilter('all')}
              className="text-blue-600 hover:text-blue-700"
            >
              Clear Filters
            </Button>
          )}
        </div>
      </Card>

      {/* No Data State */}
      {filteredTimesheets.length === 0 ? (
        <Card className="p-12">
          <div className="text-center">
            <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Data Available</h3>
            <p className="text-sm text-gray-600">
              No timesheets found for the selected filters. Try adjusting your filters or time range.
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* Utilization Metrics */}
          <UtilizationMetrics timesheets={filteredTimesheets} expectedWeeklyHours={40} />

          {/* Trend Chart */}
          <TrendChart
            timesheets={filteredTimesheets}
            title="Hours Trend Over Time"
            chartType={trendChartType}
          />

          {/* Distribution Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TimeDistributionChart
              entries={allEntries}
              groupBy="project"
              title="Time by Project"
            />
            <TimeDistributionChart
              entries={allEntries}
              groupBy="activity"
              title="Time by Activity"
            />
          </div>

          {/* Summary Stats */}
          <Card className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <p className="text-sm text-blue-600 uppercase tracking-wide mb-2">
                  Total Timesheets
                </p>
                <p className="text-3xl font-bold text-blue-900">{filteredTimesheets.length}</p>
                <p className="text-xs text-blue-600 mt-1">
                  {employeeFilter === 'all'
                    ? 'Across all employees'
                    : `For ${employees.find(e => e.id === employeeFilter)?.name}`}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-blue-600 uppercase tracking-wide mb-2">Total Entries</p>
                <p className="text-3xl font-bold text-blue-900">{allEntries.length}</p>
                <p className="text-xs text-blue-600 mt-1">Time entry records</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-blue-600 uppercase tracking-wide mb-2">
                  Unique Projects
                </p>
                <p className="text-3xl font-bold text-blue-900">
                  {new Set(allEntries.map(e => e.projectId)).size}
                </p>
                <p className="text-xs text-blue-600 mt-1">Active projects tracked</p>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
