/**
 * Week Navigator Component
 * OrangeHRM-style week selector with arrows
 */

'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatTimesheetPeriod } from '../utils/timesheetUtils';
import { addWeeks, parseISO, format } from 'date-fns';

interface WeekNavigatorProps {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  onWeekChange: (newStartDate: string, newEndDate: string) => void;
  canNavigate?: boolean;
}

export function WeekNavigator({
  startDate,
  endDate,
  onWeekChange,
  canNavigate = true,
}: WeekNavigatorProps) {
  const handlePrevious = () => {
    if (!canNavigate) return;
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    const newStart = addWeeks(start, -1);
    const newEnd = addWeeks(end, -1);
    onWeekChange(format(newStart, 'yyyy-MM-dd'), format(newEnd, 'yyyy-MM-dd'));
  };

  const handleNext = () => {
    if (!canNavigate) return;
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    const newStart = addWeeks(start, 1);
    const newEnd = addWeeks(end, 1);
    onWeekChange(format(newStart, 'yyyy-MM-dd'), format(newEnd, 'yyyy-MM-dd'));
  };

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        onClick={handlePrevious}
        disabled={!canNavigate}
        className="h-8 w-8"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <div className="px-4 py-1 bg-gray-50 rounded border border-gray-200 min-w-[200px] text-center">
        <p className="text-sm font-medium text-gray-900">
          {formatTimesheetPeriod(startDate, endDate)}
        </p>
      </div>

      <Button
        variant="outline"
        size="icon"
        onClick={handleNext}
        disabled={!canNavigate}
        className="h-8 w-8"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
