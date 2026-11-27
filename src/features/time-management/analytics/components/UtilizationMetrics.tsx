/**
 * Utilization Metrics Component
 * OrangeHRM-style utilization rates and productivity metrics
 */

'use client';

import { Card } from '@/components/ui/card';
import { Clock, TrendingUp, Calendar, Target, CheckCircle, AlertCircle } from 'lucide-react';
import type { Timesheet } from '../../shared/types';

interface UtilizationMetricsProps {
  timesheets: Timesheet[];
  expectedWeeklyHours?: number;
}

export function UtilizationMetrics({
  timesheets,
  expectedWeeklyHours = 40,
}: UtilizationMetricsProps) {
  // Calculate metrics
  const totalHours = timesheets.reduce((sum, ts) => sum + ts.totalHours, 0);
  const totalWeeks = timesheets.length;
  const avgWeeklyHours = totalWeeks > 0 ? totalHours / totalWeeks : 0;
  const utilizationRate = (avgWeeklyHours / expectedWeeklyHours) * 100;

  // Status breakdown
  const approvedTimesheets = timesheets.filter(ts => ts.status === 'approved').length;
  const submittedTimesheets = timesheets.filter(ts => ts.status === 'submitted').length;
  const draftTimesheets = timesheets.filter(ts => ts.status === 'draft').length;
  const rejectedTimesheets = timesheets.filter(ts => ts.status === 'rejected').length;

  const approvalRate = totalWeeks > 0 ? (approvedTimesheets / totalWeeks) * 100 : 0;
  const submissionRate = totalWeeks > 0 ? ((approvedTimesheets + submittedTimesheets) / totalWeeks) * 100 : 0;

  // All entries across all timesheets
  const allEntries = timesheets.flatMap(ts => ts.entries);
  const totalEntries = allEntries.length;
  const avgEntriesPerWeek = totalWeeks > 0 ? totalEntries / totalWeeks : 0;

  // Calculate billable vs non-billable (dummy logic based on project names)
  const billableHours = allEntries
    .filter(e => !e.projectName?.toLowerCase().includes('internal'))
    .reduce((sum, e) => sum + (e.duration || 0), 0);
  const nonBillableHours = totalHours - billableHours;
  const billableRate = totalHours > 0 ? (billableHours / totalHours) * 100 : 0;

  // Get utilization color
  const getUtilizationColor = (rate: number) => {
    if (rate >= 90) return 'text-green-600 bg-green-50';
    if (rate >= 70) return 'text-blue-600 bg-blue-50';
    if (rate >= 50) return 'text-amber-600 bg-amber-50';
    return 'text-red-600 bg-red-50';
  };

  const getUtilizationBorderColor = (rate: number) => {
    if (rate >= 90) return 'border-green-500';
    if (rate >= 70) return 'border-blue-500';
    if (rate >= 50) return 'border-amber-500';
    return 'border-red-500';
  };

  return (
    <div className="space-y-6">
      {/* Primary Utilization Card */}
      <Card className={`p-6 border-l-4 ${getUtilizationBorderColor(utilizationRate)}`}>
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-5 w-5 text-gray-600" />
              <h3 className="text-lg font-semibold text-gray-900">Utilization Rate</h3>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Average weekly hours vs expected {expectedWeeklyHours}h/week
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-gray-900">{utilizationRate.toFixed(1)}%</span>
              <span className="text-sm text-gray-600">
                ({avgWeeklyHours.toFixed(1)}h / {expectedWeeklyHours}h)
              </span>
            </div>
          </div>
          <div className={`p-3 rounded-full ${getUtilizationColor(utilizationRate)}`}>
            {utilizationRate >= 90 ? (
              <TrendingUp className="h-6 w-6" />
            ) : utilizationRate >= 50 ? (
              <Clock className="h-6 w-6" />
            ) : (
              <AlertCircle className="h-6 w-6" />
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all ${
                utilizationRate >= 90
                  ? 'bg-green-500'
                  : utilizationRate >= 70
                  ? 'bg-blue-500'
                  : utilizationRate >= 50
                  ? 'bg-amber-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${Math.min(utilizationRate, 100)}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Hours */}
        <Card className="p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <Clock className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600 uppercase tracking-wide">Total Hours</p>
              <p className="text-2xl font-bold text-gray-900">{totalHours.toFixed(1)}h</p>
            </div>
          </div>
          <p className="text-xs text-gray-600">Across {totalWeeks} weeks</p>
        </Card>

        {/* Average Weekly Hours */}
        <Card className="p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-green-50 rounded-lg">
              <Calendar className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600 uppercase tracking-wide">Avg Weekly</p>
              <p className="text-2xl font-bold text-gray-900">{avgWeeklyHours.toFixed(1)}h</p>
            </div>
          </div>
          <p className="text-xs text-gray-600">Per week average</p>
        </Card>

        {/* Approval Rate */}
        <Card className="p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-green-50 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600 uppercase tracking-wide">Approval Rate</p>
              <p className="text-2xl font-bold text-gray-900">{approvalRate.toFixed(0)}%</p>
            </div>
          </div>
          <p className="text-xs text-gray-600">{approvedTimesheets} approved</p>
        </Card>

        {/* Avg Entries/Week */}
        <Card className="p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-purple-50 rounded-lg">
              <Target className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600 uppercase tracking-wide">Avg Entries</p>
              <p className="text-2xl font-bold text-gray-900">{avgEntriesPerWeek.toFixed(1)}</p>
            </div>
          </div>
          <p className="text-xs text-gray-600">Entries per week</p>
        </Card>
      </div>

      {/* Status Breakdown */}
      <Card className="p-6">
        <h4 className="text-base font-semibold text-gray-900 mb-4">Timesheet Status Breakdown</h4>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-sm text-gray-700">Approved</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-900">{approvedTimesheets}</span>
              <span className="text-xs text-gray-500">({approvalRate.toFixed(0)}%)</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-sm text-gray-700">Submitted</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-900">{submittedTimesheets}</span>
              <span className="text-xs text-gray-500">
                ({totalWeeks > 0 ? ((submittedTimesheets / totalWeeks) * 100).toFixed(0) : 0}%)
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gray-500" />
              <span className="text-sm text-gray-700">Draft</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-900">{draftTimesheets}</span>
              <span className="text-xs text-gray-500">
                ({totalWeeks > 0 ? ((draftTimesheets / totalWeeks) * 100).toFixed(0) : 0}%)
              </span>
            </div>
          </div>
          {rejectedTimesheets > 0 && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <span className="text-sm text-gray-700">Rejected</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-900">{rejectedTimesheets}</span>
                <span className="text-xs text-gray-500">
                  ({totalWeeks > 0 ? ((rejectedTimesheets / totalWeeks) * 100).toFixed(0) : 0}%)
                </span>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Billable vs Non-Billable */}
      <Card className="p-6">
        <h4 className="text-base font-semibold text-gray-900 mb-4">
          Billable vs Non-Billable Hours
        </h4>
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-700">Billable Hours</span>
              <span className="text-sm font-semibold text-gray-900">
                {billableHours.toFixed(1)}h ({billableRate.toFixed(0)}%)
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-green-500"
                style={{ width: `${billableRate}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-700">Non-Billable Hours</span>
              <span className="text-sm font-semibold text-gray-900">
                {nonBillableHours.toFixed(1)}h ({(100 - billableRate).toFixed(0)}%)
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-amber-500"
                style={{ width: `${100 - billableRate}%` }}
              />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
