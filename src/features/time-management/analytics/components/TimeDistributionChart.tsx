/**
 * Time Distribution Chart Component
 * OrangeHRM-style pie/donut chart showing time distribution
 */

'use client';

import { Card } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { TimeEntry } from '../../shared/types';

interface TimeDistributionChartProps {
  entries: TimeEntry[];
  groupBy: 'project' | 'activity';
  title?: string;
}

const COLORS = [
  '#2563eb', // blue-600
  '#10b981', // green-500
  '#f59e0b', // amber-500
  '#ef4444', // red-500
  '#8b5cf6', // violet-500
  '#ec4899', // pink-500
  '#06b6d4', // cyan-500
  '#84cc16', // lime-500
  '#f97316', // orange-500
  '#6366f1', // indigo-500
];

export function TimeDistributionChart({
  entries,
  groupBy,
  title,
}: TimeDistributionChartProps) {
  // Calculate distribution data
  const distribution = entries.reduce((acc, entry) => {
    const key = groupBy === 'project' ? entry.projectName : entry.activityName;
    const hours = entry.duration || 0;

    if (!key) return acc;

    if (acc[key]) {
      acc[key] += hours;
    } else {
      acc[key] = hours;
    }

    return acc;
  }, {} as Record<string, number>);

  // Convert to array and sort by hours (descending)
  const chartData = Object.entries(distribution)
    .map(([name, value]) => ({
      name,
      value: Number(value.toFixed(2)),
      hours: `${value.toFixed(2)}h`,
    }))
    .sort((a, b) => b.value - a.value);

  const totalHours = chartData.reduce((sum, item) => sum + item.value, 0);

  if (chartData.length === 0) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {title || `Time by ${groupBy === 'project' ? 'Project' : 'Activity'}`}
        </h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          No data available
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          {title || `Time by ${groupBy === 'project' ? 'Project' : 'Activity'}`}
        </h3>
        <div className="text-sm text-gray-600">
          Total: <span className="font-semibold text-gray-900">{totalHours.toFixed(2)}h</span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={1}
            dataKey="value"
            nameKey="name"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name) => [`${Number(value).toFixed(2)} hours`, name]}
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '0.5rem',
              padding: '0.5rem',
            }}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Legend (wraps instead of overflowing) */}
      <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1.5">
        {chartData.map((item, index) => {
          const total = chartData.reduce((sum, d) => sum + d.value, 0);
          const pct = total > 0 ? (item.value / total) * 100 : 0;
          return (
            <span key={item.name} className="inline-flex items-center gap-1.5 text-xs text-gray-700">
              <span
                className="h-2.5 w-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              {item.name}
              <span className="text-gray-500 tabular-nums">{pct.toFixed(0)}%</span>
            </span>
          );
        })}
      </div>

      {/* Top Items List */}
      <div className="mt-6 pt-6 border-t">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">Top 5 Items</h4>
        <div className="space-y-2">
          {chartData.slice(0, 5).map((item, index) => {
            const percentage = (item.value / totalHours) * 100;
            return (
              <div key={index} className="flex items-center gap-3">
                <div
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-gray-900 truncate">{item.name}</span>
                    <span className="text-sm font-semibold text-gray-900 shrink-0">
                      {item.hours}
                    </span>
                  </div>
                  <div className="mt-1 w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className="h-1.5 rounded-full"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: COLORS[index % COLORS.length],
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
