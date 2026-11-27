/**
 * Timesheet Utility Functions
 */

import { format, addDays, startOfWeek, endOfWeek, parseISO } from 'date-fns';
import type { Timesheet, TimeEntry, DailySummary, ActivitySummary } from '../types';

/**
 * Calculate total hours from time entries
 */
export function calculateTotalHours(entries: TimeEntry[]): number {
  return entries.reduce((total, entry) => total + (entry.duration || 0), 0);
}

/**
 * Calculate duration from start and end time
 * @param startTime HH:mm format
 * @param endTime HH:mm format
 * @returns Hours in decimal
 */
export function calculateDuration(startTime: string, endTime: string): number {
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);

  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;

  const diffMinutes = endMinutes - startMinutes;
  return Math.round((diffMinutes / 60) * 100) / 100; // Round to 2 decimals
}

/**
 * Convert decimal hours to HH:mm format
 */
export function hoursToTime(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

/**
 * Get week dates from start date
 */
export function getWeekDates(weekStart: Date): string[] {
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i);
    dates.push(format(date, 'yyyy-MM-dd'));
  }
  return dates;
}

/**
 * Get current week range
 */
export function getCurrentWeekRange(): { start: string; end: string } {
  const now = new Date();
  const start = startOfWeek(now, { weekStartsOn: 1 }); // Monday
  const end = endOfWeek(now, { weekStartsOn: 1 }); // Sunday

  return {
    start: format(start, 'yyyy-MM-dd'),
    end: format(end, 'yyyy-MM-dd'),
  };
}

/**
 * Get daily summaries for a timesheet
 */
export function getDailySummaries(timesheet: Timesheet): DailySummary[] {
  const weekDates = getWeekDates(parseISO(timesheet.startDate));

  return weekDates.map(date => {
    const dayEntries = timesheet.entries.filter(e => e.date === date);
    const totalHours = calculateTotalHours(dayEntries);
    const blocked = timesheet.blockedDates.find(b => b.date === date);

    return {
      date,
      totalHours,
      entries: dayEntries,
      isBlocked: !!blocked,
      blockReason: blocked?.reason,
    };
  });
}

/**
 * Get activity breakdown for pie chart
 */
export function getActivityBreakdown(entries: TimeEntry[]): ActivitySummary[] {
  const activityMap = new Map<string, ActivitySummary>();
  const totalHours = calculateTotalHours(entries);

  entries.forEach(entry => {
    const key = `${entry.projectId}-${entry.activityId}`;
    const existing = activityMap.get(key);

    if (existing) {
      existing.hours += entry.duration || 0;
    } else {
      activityMap.set(key, {
        projectId: entry.projectId,
        projectName: entry.projectName || '',
        activityId: entry.activityId,
        activityName: entry.activityName || '',
        hours: entry.duration || 0,
        percentage: 0,
      });
    }
  });

  // Calculate percentages
  const summaries = Array.from(activityMap.values());
  summaries.forEach(summary => {
    summary.percentage = totalHours > 0 ? (summary.hours / totalHours) * 100 : 0;
  });

  // Sort by hours descending
  return summaries.sort((a, b) => b.hours - a.hours);
}

/**
 * Format timesheet period display
 */
export function formatTimesheetPeriod(startDate: string, endDate: string): string {
  const start = parseISO(startDate);
  const end = parseISO(endDate);

  return `${format(start, 'MMM dd')} - ${format(end, 'MMM dd, yyyy')}`;
}

/**
 * Get status color class
 */
export function getStatusColor(status: string): string {
  switch (status) {
    case 'draft':
      return 'bg-gray-100 text-gray-700 border-gray-300';
    case 'submitted':
      return 'bg-blue-100 text-blue-700 border-blue-300';
    case 'approved':
      return 'bg-green-100 text-green-700 border-green-300';
    case 'rejected':
      return 'bg-red-100 text-red-700 border-red-300';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-300';
  }
}

/**
 * Validate time entry for overlaps
 */
export function hasOverlappingEntries(entries: TimeEntry[], newEntry: TimeEntry, excludeId?: string): boolean {
  const sameDay = entries.filter(e =>
    e.date === newEntry.date &&
    e.id !== excludeId &&
    e.startTime && e.endTime &&
    newEntry.startTime && newEntry.endTime
  );

  if (sameDay.length === 0) return false;

  const newStart = timeToMinutes(newEntry.startTime!);
  const newEnd = timeToMinutes(newEntry.endTime!);

  return sameDay.some(entry => {
    const entryStart = timeToMinutes(entry.startTime!);
    const entryEnd = timeToMinutes(entry.endTime!);

    // Check for overlap
    return (newStart < entryEnd && newEnd > entryStart);
  });
}

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}
