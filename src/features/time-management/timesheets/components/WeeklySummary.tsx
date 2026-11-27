/**
 * Weekly Summary
 * Read-only matrix: project / activity rows × Mon–Sun columns, with totals.
 */

'use client';

import { useMemo } from 'react';
import { format, isToday, parseISO } from 'date-fns';
import { Card } from '@/components/ui/card';
import type { BlockedDate, TimeEntry } from '../../shared/types';
import { getWeekDates } from '../../shared/utils/timesheetUtils';
import { InfoHeading } from '@/components/ui/info-tip';
import { timesheetHelp } from '@/content/fieldHelp/timesheet';

interface WeeklySummaryProps {
  entries: TimeEntry[];
  weekStart: string;
  blockedDates: BlockedDate[];
}

const fmt = (h: number) => (h > 0 ? h.toFixed(2) : '—');

export function WeeklySummary({ entries, weekStart, blockedDates }: WeeklySummaryProps) {
  const weekDates = useMemo(() => getWeekDates(parseISO(weekStart)), [weekStart]);
  const blocked = useMemo(() => new Set(blockedDates.map(b => b.date)), [blockedDates]);

  const rows = useMemo(() => {
    const map = new Map<string, { project: string; activity: string; byDate: Record<string, number> }>();
    for (const e of entries) {
      if (!e.projectId || !e.date || !e.duration) continue;
      const activity = e.activityName || e.customActivity || '—';
      const key = `${e.projectId}::${activity}`;
      if (!map.has(key)) map.set(key, { project: e.projectName || e.projectId, activity, byDate: {} });
      const row = map.get(key)!;
      row.byDate[e.date] = (row.byDate[e.date] || 0) + e.duration;
    }
    return Array.from(map.values()).sort((a, b) =>
      `${a.project}${a.activity}`.localeCompare(`${b.project}${b.activity}`)
    );
  }, [entries]);

  const dayTotal = (date: string) => rows.reduce((s, r) => s + (r.byDate[date] || 0), 0);
  const weekTotal = weekDates.reduce((s, d) => s + dayTotal(d), 0);

  return (
    <Card className="p-0 overflow-hidden">
      <div className="px-4 py-3 border-b bg-gray-50">
        <InfoHeading as="h2" className="text-sm font-semibold text-gray-900" info={timesheetHelp.weeklySummary}>
          Weekly Summary
        </InfoHeading>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left font-medium text-gray-600 px-4 py-2 w-[240px]">Project / Activity</th>
              {weekDates.map(date => (
                <th
                  key={date}
                  className={`text-center font-medium px-2 py-2 ${
                    blocked.has(date) ? 'bg-gray-100 text-gray-400' : 'text-gray-600'
                  } ${isToday(parseISO(date)) ? 'text-blue-700' : ''}`}
                >
                  <div>{format(parseISO(date), 'EEE')}</div>
                  <div className="text-xs font-normal">{format(parseISO(date), 'MMM d')}</div>
                </th>
              ))}
              <th className="text-right font-medium text-gray-600 px-4 py-2 w-[90px]">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center text-gray-500 py-6">
                  No time recorded for this week yet.
                </td>
              </tr>
            ) : (
              rows.map(row => {
                const rowTotal = Object.values(row.byDate).reduce((a, b) => a + b, 0);
                return (
                  <tr key={`${row.project}-${row.activity}`} className="border-b last:border-b-0">
                    <td className="px-4 py-2">
                      <div className="font-medium text-gray-900 truncate">{row.project}</div>
                      <div className="text-xs text-gray-500 truncate">{row.activity}</div>
                    </td>
                    {weekDates.map(date => (
                      <td
                        key={date}
                        className={`text-center tabular-nums px-2 py-2 ${blocked.has(date) ? 'bg-gray-100' : ''} ${
                          row.byDate[date] ? 'text-gray-900' : 'text-gray-300'
                        }`}
                      >
                        {fmt(row.byDate[date] || 0)}
                      </td>
                    ))}
                    <td className="text-right tabular-nums font-semibold px-4 py-2">{rowTotal.toFixed(2)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot>
            <tr className="border-t bg-gray-50 font-semibold">
              <td className="px-4 py-2 text-gray-900">Daily Total</td>
              {weekDates.map(date => (
                <td key={date} className="text-center tabular-nums px-2 py-2 text-gray-900">
                  {fmt(dayTotal(date))}
                </td>
              ))}
              <td className="text-right tabular-nums px-4 py-2 text-blue-700">{weekTotal.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}
