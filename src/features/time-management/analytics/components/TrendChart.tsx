/**
 * Trend Chart Component
 * OrangeHRM-style line chart showing time trends over weeks/months
 */

'use client';

import { Card } from '@/components/ui/card';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';
import type { Timesheet } from '../../shared/types';
import { format, parseISO } from 'date-fns';

interface TrendChartProps {
  timesheets: Timesheet[];
  title?: string;
  chartType?: 'line' | 'area';
}

export function TrendChart({
  timesheets,
  title = 'Weekly Hours Trend',
  chartType = 'area',
}: TrendChartProps) {
  // One point per week: sum hours across all employees' timesheets for that week
  const byWeek = new Map<string, { hours: number; entries: number; timesheets: number; endDate: string }>();
  for (const ts of timesheets) {
    const w = byWeek.get(ts.startDate) ?? { hours: 0, entries: 0, timesheets: 0, endDate: ts.endDate };
    w.hours += ts.totalHours;
    w.entries += ts.entries.length;
    w.timesheets += 1;
    byWeek.set(ts.startDate, w);
  }
  const chartData = Array.from(byWeek.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([startDate, w]) => ({
      period: format(parseISO(startDate), 'MMM dd'),
      fullPeriod: `${format(parseISO(startDate), 'MMM dd')} - ${format(parseISO(w.endDate), 'MMM dd')}`,
      hours: w.hours,
      entries: w.entries,
      timesheets: w.timesheets,
    }));

  // Calculate statistics
  const totalHours = chartData.reduce((sum, item) => sum + item.hours, 0);
  const avgHours = chartData.length > 0 ? totalHours / chartData.length : 0;
  const maxHours = Math.max(...chartData.map(item => item.hours), 0);
  const minHours = chartData.length > 0 ? Math.min(...chartData.map(item => item.hours)) : 0;

  if (chartData.length === 0) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          No data available
        </div>
      </Card>
    );
  }

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-lg">
          <p className="text-sm font-semibold text-gray-900 mb-2">{data.fullPeriod}</p>
          <div className="space-y-1">
            <p className="text-sm text-gray-700">
              <span className="font-medium">Hours:</span> {data.hours.toFixed(2)}h
            </p>
            <p className="text-sm text-gray-700">
              <span className="font-medium">Entries:</span> {data.entries}
            </p>
            <p className="text-sm text-gray-700">
              <span className="font-medium">Timesheets:</span> {data.timesheets}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <Card className="p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>

        {/* Statistics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-3 bg-blue-50 rounded-lg">
            <p className="text-xs text-blue-600 uppercase tracking-wide mb-1">Total Hours</p>
            <p className="text-xl font-bold text-blue-900">{totalHours.toFixed(1)}h</p>
          </div>
          <div className="p-3 bg-green-50 rounded-lg">
            <p className="text-xs text-green-600 uppercase tracking-wide mb-1">Average</p>
            <p className="text-xl font-bold text-green-900">{avgHours.toFixed(1)}h</p>
          </div>
          <div className="p-3 bg-amber-50 rounded-lg">
            <p className="text-xs text-amber-600 uppercase tracking-wide mb-1">Peak</p>
            <p className="text-xl font-bold text-amber-900">{maxHours.toFixed(1)}h</p>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">Minimum</p>
            <p className="text-xl font-bold text-gray-900">{minHours.toFixed(1)}h</p>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        {chartType === 'area' ? (
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="period"
              stroke="#6b7280"
              style={{ fontSize: '12px' }}
              tick={{ fill: '#6b7280' }}
            />
            <YAxis
              stroke="#6b7280"
              style={{ fontSize: '12px' }}
              tick={{ fill: '#6b7280' }}
              label={{ value: 'Hours', angle: -90, position: 'insideLeft', fill: '#6b7280' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="hours"
              stroke="#2563eb"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorHours)"
            />
          </AreaChart>
        ) : (
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="period"
              stroke="#6b7280"
              style={{ fontSize: '12px' }}
              tick={{ fill: '#6b7280' }}
            />
            <YAxis
              stroke="#6b7280"
              style={{ fontSize: '12px' }}
              tick={{ fill: '#6b7280' }}
              label={{ value: 'Hours', angle: -90, position: 'insideLeft', fill: '#6b7280' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            <Line
              type="monotone"
              dataKey="hours"
              stroke="#2563eb"
              strokeWidth={2}
              dot={{ fill: '#2563eb', r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        )}
      </ResponsiveContainer>

      {/* Trend Indicator */}
      <div className="mt-4 pt-4 border-t">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Trend Analysis:</span>
          {chartData.length >= 2 && (
            <span className="font-medium text-gray-900">
              {chartData[chartData.length - 1].hours > chartData[chartData.length - 2].hours ? (
                <span className="text-green-600">↑ Increasing</span>
              ) : chartData[chartData.length - 1].hours < chartData[chartData.length - 2].hours ? (
                <span className="text-red-600">↓ Decreasing</span>
              ) : (
                <span className="text-gray-600">→ Stable</span>
              )}
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}
