/**
 * Timesheet Entries Table
 * AHNI / OrangeHRM-style editable entry rows:
 *   Project | Activity | Date | Hours | Description | Actions
 *
 * Project: the AHNI projects the staff member is assigned to (Workforce Database).
 * Activity: pick one of the project's activities for your location (set up on
 * Time Management → Projects; searchable, grouped), or choose "Custom activity…"
 * and type what you did. A custom activity stays on this entry only.
 */

'use client';

import { useState } from 'react';
import { CalendarIcon, Check, ChevronsUpDown, Copy, List, Trash2 } from 'lucide-react';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useMyActivities,
  useMyTimesheetProjects,
} from '../../shared/api/timeProjects';
import type { BlockedDate, Project, TimeEntry } from '../../shared/types';
import { InfoTip } from '@/components/ui/info-tip';
import { timesheetHelp } from '@/content/fieldHelp/timesheet';

export type EntryField = 'project' | 'activity' | 'date' | 'hours';
export type EntryErrors = Record<string, Partial<Record<EntryField, string>>>;

interface TimesheetEntriesTableProps {
  entries: TimeEntry[];
  onChange: (entries: TimeEntry[]) => void;
  periodStart: string;
  periodEnd: string;
  blockedDates: BlockedDate[];
  readonly?: boolean;
  errors?: EntryErrors;
}

const CUSTOM = '__custom__';
const errorRing = 'border-red-500 ring-1 ring-red-500';

export function TimesheetEntriesTable({
  entries,
  onChange,
  periodStart,
  periodEnd,
  blockedDates,
  readonly = false,
  errors = {},
}: TimesheetEntriesTableProps) {
  const { data: myProjects = [], isLoading: projectsLoading } = useMyTimesheetProjects();
  // Shape AHNI projects like the timesheet's Project type (activities are loaded per row).
  const projects: Project[] = myProjects.map(p => ({
    id: String(p.id),
    name: p.title,
    code: p.project_id,
    isActive: p.status !== 'CLOSED',
    startDate: p.start_date || '',
    endDate: p.end_date || undefined,
    activities: [],
  }));

  const update = (id: string, patch: Partial<TimeEntry>) =>
    onChange(entries.map(e => (e.id === id ? { ...e, ...patch } : e)));

  const copy = (entry: TimeEntry) => {
    const index = entries.findIndex(e => e.id === entry.id);
    const next = [...entries];
    next.splice(index + 1, 0, { ...entry, id: `new-${Date.now()}` });
    onChange(next);
  };

  const remove = (id: string) => onChange(entries.filter(e => e.id !== id));

  const total = entries.reduce((sum, e) => sum + (e.duration || 0), 0);
  const colCount = readonly ? 5 : 6;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1100px] table-fixed text-sm">
        <thead>
          <tr className="border-b bg-gray-50 text-gray-600">
            <th className="text-left font-medium px-3 py-2.5 w-[230px]">
              <span className="inline-flex items-center gap-1">
                Project <InfoTip label="Project" content={timesheetHelp.project} />
              </span>
            </th>
            <th className="text-left font-medium px-3 py-2.5 w-[270px]">
              <span className="inline-flex items-center gap-1">
                Activity <InfoTip label="Activity" content={timesheetHelp.activity} />
              </span>
            </th>
            <th className="text-left font-medium px-3 py-2.5 w-[185px]">
              <span className="inline-flex items-center gap-1">
                Date <InfoTip label="Date" content={timesheetHelp.date} />
              </span>
            </th>
            <th className="text-left font-medium px-3 py-2.5 w-[120px]">
              <span className="inline-flex items-center gap-1">
                Hours <InfoTip label="Hours" content={timesheetHelp.hours} />
              </span>
            </th>
            <th className="text-left font-medium px-3 py-2.5">
              <span className="inline-flex items-center gap-1">
                Description <InfoTip label="Description" content={timesheetHelp.description} />
              </span>
            </th>
            {!readonly && (
              <th className="text-center font-medium px-3 py-2.5 w-[96px] sticky right-0 bg-gray-50 shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.15)]">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {entries.length === 0 ? (
            <tr>
              <td colSpan={colCount} className="text-center text-gray-500 py-10">
                {readonly ? 'No entries on this timesheet.' : 'No entries yet. Click “Add Entry” to record your time.'}
              </td>
            </tr>
          ) : (
            entries.map(entry =>
              readonly ? (
                <ReadonlyRow key={entry.id} entry={entry} />
              ) : (
                <EditableRow
                  key={entry.id}
                  entry={entry}
                  projects={projects}
                  projectsLoading={projectsLoading}
                  error={errors[entry.id]}
                  periodStart={periodStart}
                  periodEnd={periodEnd}
                  blockedDates={blockedDates}
                  onUpdate={patch => update(entry.id, patch)}
                  onCopy={() => copy(entry)}
                  onRemove={() => remove(entry.id)}
                />
              )
            )
          )}
        </tbody>
        {entries.length > 0 && (
          <tfoot>
            <tr className="border-t bg-gray-50 font-semibold">
              <td colSpan={3} className="px-3 py-2.5 text-right text-gray-700">
                Total
              </td>
              <td className="px-3 py-2.5 tabular-nums text-blue-700">{total.toFixed(2)}h</td>
              <td />
              {!readonly && <td className="sticky right-0 bg-gray-50" />}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------

interface EditableRowProps {
  entry: TimeEntry;
  projects: Project[];
  projectsLoading?: boolean;
  error?: Partial<Record<EntryField, string>>;
  periodStart: string;
  periodEnd: string;
  blockedDates: BlockedDate[];
  onUpdate: (patch: Partial<TimeEntry>) => void;
  onCopy: () => void;
  onRemove: () => void;
}

function EditableRow({
  entry,
  projects,
  projectsLoading,
  error = {},
  periodStart,
  periodEnd,
  blockedDates,
  onUpdate,
  onCopy,
  onRemove,
}: EditableRowProps) {
  const project = projects.find(p => p.id === entry.projectId);
  const isCustom = entry.activityType === 'custom';

  // The staff member's projects, plus the row's current project if it is no longer one of them
  const projectOptions = [
    ...projects.filter(p => p.isActive || p.id === entry.projectId),
    ...(entry.projectId && !project && entry.projectName
      ? [{ id: entry.projectId, name: entry.projectName, code: '', isActive: false, startDate: '', activities: [] }]
      : []),
  ];

  // The project's activities for this staff member's location (plus all-location ones)
  const { data: myActivities = [], isLoading: activitiesLoading } = useMyActivities(entry.projectId);
  const activityOptions = myActivities.map(a => ({
    id: a.id,
    name: a.full_name,
    group: a.group || (a.location ? a.location_name : 'General'),
    isActive: a.is_active,
  }));
  // Keep showing the row's saved activity when it isn't on the list (e.g. older entries).
  if (!isCustom && entry.activityId && entry.activityName && !activityOptions.some(a => a.id === entry.activityId)) {
    activityOptions.push({ id: entry.activityId, name: entry.activityName, group: 'Saved', isActive: false });
  }
  const groupedActivities = activityOptions.reduce<Record<string, typeof activityOptions>>((acc, a) => {
    (acc[a.group] ||= []).push(a);
    return acc;
  }, {});
  const [activityOpen, setActivityOpen] = useState(false);
  const selectedActivity = activityOptions.find(a => a.id === entry.activityId);

  const handleProject = (projectId: string) => {
    const p = projects.find(x => x.id === projectId);
    onUpdate({
      projectId,
      projectName: p?.name,
      // configured activities belong to a project, so clear them; keep custom text
      ...(!isCustom && { activityId: '', activityName: undefined }),
    });
  };

  const handleActivity = (value: string) => {
    if (value === CUSTOM) {
      onUpdate({ activityType: 'custom', activityId: '', activityName: undefined, customActivity: '' });
      return;
    }
    onUpdate({
      activityType: 'project',
      activityId: value,
      activityName: activityOptions.find(a => a.id === value)?.name,
      customActivity: undefined,
    });
  };

  const backToList = () =>
    onUpdate({ activityType: 'project', activityId: '', activityName: undefined, customActivity: undefined });

  return (
    <tr className="border-b last:border-b-0 align-top">
      {/* Project */}
      <td className="px-3 py-2.5">
        <Select value={entry.projectId || undefined} onValueChange={handleProject}>
          <SelectTrigger className={error.project ? errorRing : ''}>
            <SelectValue placeholder="Select project" />
          </SelectTrigger>
          <SelectContent>
            {projectOptions.length === 0 ? (
              <SelectItem value="__none__" disabled>
                {projectsLoading ? 'Loading your projects…' : 'No projects assigned to you. Ask HR.'}
              </SelectItem>
            ) : (
              projectOptions.map(p => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                  {!p.isActive && ' (inactive)'}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
        <FieldError message={error.project} />
      </td>

      {/* Activity: configured list OR custom */}
      <td className="px-3 py-2.5">
        {isCustom ? (
          <div className="flex items-center gap-1.5">
            <Input
              autoFocus={!entry.customActivity}
              placeholder="Type the custom activity"
              value={entry.customActivity ?? ''}
              onChange={e =>
                onUpdate({
                  customActivity: e.target.value,
                  activityName: e.target.value,
                  activityId: `custom:${e.target.value.trim()}`,
                })
              }
              className={error.activity ? errorRing : ''}
              aria-label="Custom activity"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9 shrink-0"
              onClick={backToList}
              title="Choose from the project's activity list"
              aria-label="Choose from the project's activity list"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Popover open={activityOpen} onOpenChange={setActivityOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={activityOpen}
                disabled={!project}
                className={`w-full justify-between font-normal ${error.activity ? errorRing : ''}`}
              >
                <span className={`truncate ${selectedActivity ? '' : 'text-muted-foreground'}`}>
                  {selectedActivity?.name || (project ? 'Select activity' : 'Select project first')}
                </span>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[360px] p-0" align="start">
              <Command>
                <CommandInput placeholder="Search activities (e.g. FIN 1.1)" />
                <CommandList className="max-h-72">
                  <CommandEmpty>
                    {activitiesLoading ? 'Loading activities…' : 'No activity matches. Use a custom activity.'}
                  </CommandEmpty>
                  {Object.entries(groupedActivities).map(([group, items]) => (
                    <CommandGroup key={group} heading={group}>
                      {items.map(a => (
                        <CommandItem
                          key={a.id}
                          value={`${a.name} ${a.id}`}
                          onSelect={() => {
                            handleActivity(a.id);
                            setActivityOpen(false);
                          }}
                        >
                          <Check
                            className={`mr-2 h-4 w-4 ${entry.activityId === a.id ? 'opacity-100' : 'opacity-0'}`}
                          />
                          {a.name}
                          {!a.isActive && <span className="ml-1 text-xs text-gray-400">(off)</span>}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ))}
                  <CommandSeparator />
                  <CommandGroup>
                    <CommandItem
                      value="__custom__ custom activity"
                      className="text-blue-700"
                      onSelect={() => {
                        handleActivity(CUSTOM);
                        setActivityOpen(false);
                      }}
                    >
                      + Custom activity…
                    </CommandItem>
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        )}
        {isCustom && !error.activity && (
          <p className="text-xs text-gray-500 mt-1">Custom: recorded on this entry only</p>
        )}
        <FieldError message={error.activity} />
      </td>

      {/* Date */}
      <td className="px-3 py-2.5">
        <DateCell
          value={entry.date}
          periodStart={periodStart}
          periodEnd={periodEnd}
          blockedDates={blockedDates}
          invalid={!!error.date}
          onChange={date => onUpdate({ date })}
        />
        <FieldError message={error.date} />
      </td>

      {/* Hours */}
      <td className="px-3 py-2.5">
        <Input
          type="number"
          min="0"
          max="24"
          step="0.5"
          inputMode="decimal"
          value={entry.duration ?? ''}
          onChange={e =>
            onUpdate({
              duration: e.target.value === '' ? undefined : parseFloat(e.target.value),
              startTime: undefined,
              endTime: undefined,
            })
          }
          className={`tabular-nums ${error.hours ? errorRing : ''}`}
          aria-label="Hours"
        />
        <FieldError message={error.hours} />
      </td>

      {/* Description */}
      <td className="px-3 py-2.5">
        <Textarea
          placeholder="Enter description"
          value={entry.comment ?? ''}
          onChange={e => onUpdate({ comment: e.target.value })}
          rows={2}
          className="min-h-[40px] resize-y"
          aria-label="Description"
        />
      </td>

      {/* Actions (pinned so they never scroll out of view) */}
      <td className="px-3 py-2.5 sticky right-0 bg-white shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.15)]">
        <div className="flex items-center justify-center gap-1">
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={onCopy} title="Copy entry" aria-label="Copy entry">
            <Copy className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
            onClick={onRemove}
            title="Delete entry"
            aria-label="Delete entry"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
}

function ReadonlyRow({ entry }: { entry: TimeEntry }) {
  const isCustom = entry.activityType === 'custom';
  return (
    <tr className="border-b last:border-b-0 align-top">
      <td className="px-3 py-2.5 text-gray-900">{entry.projectName || '—'}</td>
      <td className="px-3 py-2.5 text-gray-900">
        {entry.activityName || entry.customActivity || '—'}
        {isCustom && (
          <span className="ml-2 text-[10px] uppercase tracking-wide bg-blue-50 text-blue-700 rounded px-1.5 py-0.5">
            Custom
          </span>
        )}
      </td>
      <td className="px-3 py-2.5 text-gray-900">
        {entry.date ? format(parseISO(entry.date), 'EEE, MMM d, yyyy') : '—'}
      </td>
      <td className="px-3 py-2.5 font-medium tabular-nums">{(entry.duration ?? 0).toFixed(2)}h</td>
      <td className="px-3 py-2.5 text-gray-600">{entry.comment || '—'}</td>
    </tr>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-red-600 mt-1">{message}</p>;
}

interface DateCellProps {
  value: string;
  periodStart: string;
  periodEnd: string;
  blockedDates: BlockedDate[];
  invalid: boolean;
  onChange: (date: string) => void;
}

function DateCell({ value, periodStart, periodEnd, blockedDates, invalid, onChange }: DateCellProps) {
  const [open, setOpen] = useState(false);
  const blocked = new Map(blockedDates.map(b => [b.date, b.reason]));
  const selected = value ? parseISO(value) : undefined;
  const blockedReason = value ? blocked.get(value) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={`w-full justify-start text-left font-normal ${
            invalid || blockedReason ? errorRing + ' bg-red-50' : ''
          }`}
        >
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
          {selected ? format(selected, 'EEE, MMM d') : <span className="text-gray-500">Pick a date</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? parseISO(periodStart)}
          onSelect={date => {
            if (!date) return;
            onChange(format(date, 'yyyy-MM-dd'));
            setOpen(false);
          }}
          disabled={date => {
            const d = format(date, 'yyyy-MM-dd');
            return d < periodStart || d > periodEnd || blocked.has(d);
          }}
          initialFocus
        />
        <div className="px-3 py-2 border-t text-xs text-gray-500 max-w-[280px]">
          Only days in this timesheet period are selectable. Weekends and holidays are blocked.
        </div>
      </PopoverContent>
    </Popover>
  );
}
