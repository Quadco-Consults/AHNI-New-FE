/**
 * Leave Configuration (OrangeHRM "Leave → Configure").
 *
 * Four tabs, synced to ?tab=period|types|workweek|holidays:
 *  - Leave Period: when the leave year starts
 *  - Leave Types: the kinds of leave employees can take
 *  - Work Week: full / half / non-working days (drive leave day calculation)
 *  - Holidays: public holidays, optionally repeating every year
 *
 * All rules live in the leave store / engine; this page only collects input.
 */

'use client';

import { useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { addDays, format, isValid, parseISO } from 'date-fns';
import { CalendarCog, Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import DataTable from '@/components/Table/DataTable';
import MoreOptionsHorizontalIcon from '@/components/icons/MoreOptionsHorizontalIcon';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ColumnDef } from '@tanstack/react-table';
import { usePaged } from '../lib/usePaged';
import { LeaveTypeLabel } from '../components/LeaveStatus';
import { formatDays, getPeriodFor, getPeriodOptions, periodLabel } from '../lib/leaveEngine';
import { isAdmin, leaveActions, useCurrentUser, useLeaveState } from '../store/leaveStore';
import type { Holiday, LeavePeriod, LeavePeriodConfig, LeaveType, WorkDayType } from '../types';
import { FieldLabel, InfoHeading, InfoTip } from '@/components/ui/info-tip';
import { leaveHelp } from '@/content/fieldHelp/leave';

const TABS = ['period', 'types', 'workweek', 'holidays'] as const;
type TabKey = (typeof TABS)[number];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
/** Days in a month using a non-leap reference year (matches the store's validation). */
const daysInMonth = (month: number) => new Date(2025, month, 0).getDate();

const SITUATIONAL_HINT = 'Only available to employees who have an entitlement, e.g. maternity';

// ===========================================================================
// Page
// ===========================================================================
export function LeaveConfigurePage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const raw = searchParams?.get('tab');
  const tab: TabKey = (TABS as readonly string[]).includes(raw ?? '') ? (raw as TabKey) : 'period';

  const user = useCurrentUser();
  const readOnly = !isAdmin(user);

  const changeTab = (value: string) => {
    const params = new URLSearchParams(searchParams?.toString());
    params.set('tab', value);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <CalendarCog className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">Leave Configuration</h1>
          </div>
          <p className="text-sm text-gray-600">
            Leave types and public holidays used to calculate leave. The AHNi leave year and work week are fixed.
          </p>
        </div>
      </div>

      {readOnly && (
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Lock className="h-4 w-4 mt-0.5 shrink-0" />
          <span>
            Only HR can change leave configuration.
          </span>
        </div>
      )}

      <Tabs value={tab} onValueChange={changeTab} className="space-y-4">
        <div className="overflow-x-auto">
          <TabsList>
            <TabsTrigger value="period">Leave Period</TabsTrigger>
            <TabsTrigger value="types">Leave Types</TabsTrigger>
            <TabsTrigger value="workweek">Work Week</TabsTrigger>
            <TabsTrigger value="holidays">Holidays</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="period">
          <LeavePeriodTab readOnly />
          <p className="mt-3 text-sm text-gray-600">
            The AHNi leave year is the <strong>calendar year, 1 January to 31 December</strong> (Manual 5.5.1). Leave
            can&apos;t cross 1 January: leave over that date is two requests. Up to 10 unused annual leave days carry over
            and must be used by the end of the next calendar year.
          </p>
        </TabsContent>
        <TabsContent value="types">
          <LeaveTypesTab readOnly={readOnly} />
        </TabsContent>
        <TabsContent value="workweek">
          <WorkWeekTab readOnly />
          <p className="mt-3 text-sm text-gray-600">
            Leave days are working days, <strong>Monday to Friday</strong>, minus public holidays (Holidays tab). A leave
            type can be set to count weekends or holidays on the server if HR needs it.
          </p>
        </TabsContent>
        <TabsContent value="holidays">
          <HolidaysTab readOnly={readOnly} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ===========================================================================
// Leave Period
// ===========================================================================
function LeavePeriodTab({ readOnly }: { readOnly: boolean }) {
  const { periodConfig } = useLeaveState();
  // Re-mount the form when the stored config changes (e.g. demo reset)
  return <LeavePeriodForm key={`${periodConfig.startMonth}-${periodConfig.startDay}`} config={periodConfig} readOnly={readOnly} />;
}

function LeavePeriodForm({ config, readOnly }: { config: LeavePeriodConfig; readOnly: boolean }) {
  const [month, setMonth] = useState(config.startMonth);
  const [day, setDay] = useState(config.startDay);
  const [error, setError] = useState<string>();

  const maxDay = daysInMonth(month);
  const current = getPeriodFor(config);
  const next = getPeriodFor(config, format(addDays(parseISO(current.end), 1), 'yyyy-MM-dd'));
  const dirty = month !== config.startMonth || day !== config.startDay;
  const draftPeriod = dirty ? getPeriodFor({ startMonth: month, startDay: Math.min(day, maxDay) }) : undefined;

  const save = () => {
    const err = leaveActions.setPeriodConfig({ startMonth: month, startDay: day });
    if (err) return setError(err);
    setError(undefined);
    toast.success('Leave period saved');
  };

  return (
    <Card className="p-5 space-y-5">
      <div>
        <InfoHeading as="h2" className="text-lg font-semibold text-gray-900" info={leaveHelp.leavePeriodStart}>Leave Period</InfoHeading>
        <p className="text-sm text-gray-600">Entitlements and balances are tracked per leave period.</p>
      </div>

      <form
        className="flex flex-col sm:flex-row sm:items-end gap-4"
        onSubmit={e => {
          e.preventDefault();
          save();
        }}
      >
        <div className="space-y-1.5">
          <FieldLabel htmlFor="period-month" info={leaveHelp.leavePeriodStart}>Start Month</FieldLabel>
          <Select
            value={String(month)}
            onValueChange={v => {
              const m = Number(v);
              setMonth(m);
              setDay(d => Math.min(d, daysInMonth(m)));
              setError(undefined);
            }}
            disabled={readOnly}
          >
            <SelectTrigger id="period-month" className="w-full sm:w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((m, i) => (
                <SelectItem key={m} value={String(i + 1)}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="period-day">Start Date</Label>
          <Select
            value={String(day)}
            onValueChange={v => {
              setDay(Number(v));
              setError(undefined);
            }}
            disabled={readOnly}
          >
            <SelectTrigger id="period-day" className="w-full sm:w-[110px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: maxDay }, (_, i) => i + 1).map(d => (
                <SelectItem key={d} value={String(d)}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={readOnly || !dirty}>
          Save
        </Button>
      </form>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {dirty && !readOnly && (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2">
          Changing the leave period start means existing entitlements (which belong to the old periods) no longer
          line up — employees&apos; balances will show 0 until entitlements are added for the new period.
        </p>
      )}
      {draftPeriod && (
        <p className="text-xs text-gray-500">
          After saving, the current leave period will be <strong>{periodLabel(draftPeriod)}</strong>.
        </p>
      )}

      <div className="rounded-md border bg-gray-50 px-4 py-3 text-sm space-y-1">
        <p>
          <span className="text-gray-600">Current leave period: </span>
          <span className="font-medium text-gray-900">{periodLabel(current)}</span>
        </p>
        <p>
          <span className="text-gray-600">Next leave period: </span>
          <span className="font-medium text-gray-900">{periodLabel(next)}</span>
        </p>
      </div>
    </Card>
  );
}

// ===========================================================================
// Leave Types
// ===========================================================================
const SWATCHES = ['#2563eb', '#16a34a', '#dc2626', '#f59e0b', '#9333ea', '#db2777', '#0891b2', '#64748b'];

type TypeForm = { name: string; isSituational: boolean; color: string };
const emptyTypeForm: TypeForm = { name: '', isSituational: false, color: SWATCHES[0] };

function LeaveTypesTab({ readOnly }: { readOnly: boolean }) {
  const { leaveTypes, entitlements, requests } = useLeaveState();

  const [dialogMode, setDialogMode] = useState<'add' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string>();
  const [form, setForm] = useState<TypeForm>(emptyTypeForm);
  const [formError, setFormError] = useState<string>();
  const [pendingDelete, setPendingDelete] = useState<LeaveType | null>(null);

  const usage = useMemo(() => {
    const map = new Map<string, { ent: number; req: number }>();
    const get = (id: string) => map.get(id) ?? map.set(id, { ent: 0, req: 0 }).get(id)!;
    for (const e of entitlements) get(e.leaveTypeId).ent++;
    for (const r of requests) get(r.leaveTypeId).req++;
    return map;
  }, [entitlements, requests]);

  const openAdd = () => {
    setForm(emptyTypeForm);
    setEditingId(undefined);
    setFormError(undefined);
    setDialogMode('add');
  };
  const openEdit = (t: LeaveType) => {
    setForm({ name: t.name, isSituational: t.isSituational, color: t.color });
    setEditingId(t.id);
    setFormError(undefined);
    setDialogMode('edit');
  };
  const save = async () => {
    const err =
      dialogMode === 'add'
        ? await leaveActions.addLeaveType(form)
        : editingId
        ? await leaveActions.updateLeaveType(editingId, form)
        : undefined;
    if (err) return setFormError(err);
    toast.success(dialogMode === 'add' ? `Leave type “${form.name.trim()}” added` : 'Leave type updated');
    setDialogMode(null);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const err = await leaveActions.deleteLeaveType(pendingDelete.id);
    if (err) toast.error(err, { description: 'Use the Status switch to deactivate it — existing records are kept.' });
    else toast.success(`Leave type “${pendingDelete.name}” deleted`);
    setPendingDelete(null);
  };

  const typePage = usePaged(leaveTypes);
  const typeColumns: ColumnDef<LeaveType>[] = [
    { id: 'name', header: 'Name', cell: ({ row }) => <LeaveTypeLabel type={row.original} className="font-medium" /> },
    {
      id: 'usage',
      header: 'In use',
      cell: ({ row }) => {
        const u = usage.get(row.original.id) ?? { ent: 0, req: 0 };
        return (
          <span className="text-gray-600">
            {u.ent} {u.ent === 1 ? 'entitlement' : 'entitlements'} · {u.req} {u.req === 1 ? 'request' : 'requests'}
          </span>
        );
      },
    },
    {
      id: 'status',
      header: () => (
        <span className="inline-flex items-center gap-1">
          Status <InfoTip label="Status" content={leaveHelp.leaveTypeActive} />
        </span>
      ),
      cell: ({ row }) => {
        const t = row.original;
        return (
          <label className="inline-flex items-center gap-2 text-gray-700">
            <Switch
              checked={t.isActive}
              disabled={readOnly}
              onCheckedChange={async v => {
                const err = await leaveActions.updateLeaveType(t.id, { isActive: v });
                if (err) return void toast.error(err);
                toast.success(v ? `“${t.name}” activated` : `“${t.name}” deactivated — hidden from new applications`);
              }}
              aria-label={`${t.name} active`}
            />
            <span className={`p-1 rounded-lg text-xs ${t.isActive ? 'bg-green-50 text-green-500' : 'bg-gray-50 text-gray-500'}`}>
              {t.isActive ? 'Active' : 'Inactive'}
            </span>
          </label>
        );
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const t = row.original;
        const u = usage.get(t.id) ?? { ent: 0, req: 0 };
        const inUse = u.ent + u.req > 0;
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" className="flex gap-2 py-6" disabled={readOnly} aria-label="Row actions">
                <MoreOptionsHorizontalIcon />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-fit">
              <div className="flex flex-col items-start justify-between gap-1">
                <Button className="w-full flex items-center justify-start gap-2" variant="ghost" onClick={() => openEdit(t)}>
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
                <Button
                  className="w-full flex items-center justify-start gap-2 text-red-500"
                  variant="ghost"
                  onClick={() => setPendingDelete(t)}
                  title={inUse ? 'In use — deleting is blocked; deactivate it instead' : 'Delete'}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        );
      },
    },
  ];

  return (
    <Card className="p-0 overflow-hidden">
      <div className="p-5 border-b flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Leave Types</h2>
          <p className="text-sm text-gray-600">Inactive types are hidden from new leave applications.</p>
        </div>
        <Button onClick={openAdd} disabled={readOnly}>
          <Plus className="h-4 w-4 mr-2" />
          Add Leave Type
        </Button>
      </div>

      {leaveTypes.length === 0 ? (
        <div className="text-center text-sm text-gray-500 py-8">No leave types yet.</div>
      ) : (
        <div className="px-4 pb-4">
          <DataTable data={typePage.pageRows} columns={typeColumns} pagination={typePage.pagination} />
        </div>
      )}

      <div className="px-5 py-3 border-t bg-blue-50/50 text-xs text-gray-600">
        Leave types with entitlements or requests can&apos;t be deleted — switch them off instead (existing records are
        kept).
      </div>

      {/* Add / edit leave type */}
      <Dialog open={dialogMode !== null} onOpenChange={o => !o && setDialogMode(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{dialogMode === 'add' ? 'Add Leave Type' : 'Edit Leave Type'}</DialogTitle>
            <DialogDescription>Leave types appear in the Leave Type dropdown when applying for leave.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4 py-2"
            onSubmit={e => {
              e.preventDefault();
              save();
            }}
          >
            <div className="space-y-1.5">
              <FieldLabel htmlFor="lt-name" required info={leaveHelp.leaveTypeName}>Name</FieldLabel>
              <Input
                id="lt-name"
                value={form.name}
                onChange={e => {
                  setForm({ ...form, name: e.target.value });
                  setFormError(undefined);
                }}
                className={formError ? 'border-red-500 ring-1 ring-red-500' : ''}
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <FieldLabel info={leaveHelp.leaveTypeColor}>Colour</FieldLabel>
              <div className="flex flex-wrap items-center gap-2">
                {SWATCHES.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm({ ...form, color: c })}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      form.color.toLowerCase() === c ? 'border-gray-900 scale-110' : 'border-white ring-1 ring-gray-200'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Colour ${c}`}
                    aria-pressed={form.color.toLowerCase() === c}
                  />
                ))}
                <input
                  type="color"
                  value={form.color}
                  onChange={e => setForm({ ...form, color: e.target.value })}
                  className="h-8 w-10 cursor-pointer rounded border bg-white p-0.5"
                  aria-label="Custom colour"
                  title="Custom colour"
                />
              </div>
            </div>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogMode(null)}>
                Cancel
              </Button>
              <Button type="submit">{dialogMode === 'add' ? 'Add Leave Type' : 'Save'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete leave type */}
      <ConfirmationDialog
        open={!!pendingDelete}
        title={`Delete “${pendingDelete?.name ?? ''}”?`}
        description="This removes the leave type permanently. Leave types that have entitlements or leave records can't be deleted — deactivate them instead."
        onCancel={() => setPendingDelete(null)}
        onOk={confirmDelete}
      />
    </Card>
  );
}

// ===========================================================================
// Work Week
// ===========================================================================
/** Display order Mon..Sun → store index (0 = Sunday). */
const WEEK_ROWS: { label: string; index: number }[] = [
  { label: 'Monday', index: 1 },
  { label: 'Tuesday', index: 2 },
  { label: 'Wednesday', index: 3 },
  { label: 'Thursday', index: 4 },
  { label: 'Friday', index: 5 },
  { label: 'Saturday', index: 6 },
  { label: 'Sunday', index: 0 },
];
const DAY_TYPE_LABEL: Record<WorkDayType, string> = {
  full: 'Full Day',
  half: 'Half Day',
  non_working: 'Non-working Day',
};
const DAY_TYPE_VALUE: Record<WorkDayType, number> = { full: 1, half: 0.5, non_working: 0 };

function WorkWeekTab({ readOnly }: { readOnly: boolean }) {
  const { workWeek } = useLeaveState();
  const total = workWeek.reduce((s, d) => s + DAY_TYPE_VALUE[d], 0);

  return (
    <Card className="p-0 overflow-hidden">
      <div className="p-5 border-b">
        <InfoHeading as="h2" className="text-lg font-semibold text-gray-900" info={leaveHelp.workWeek}>Work Week</InfoHeading>
        <p className="text-sm text-gray-600">
          These settings drive leave day calculation — non-working days (e.g. weekends) aren&apos;t deducted from
          balances, and half days deduct 0.5.
        </p>
      </div>
      <ul className="divide-y">
        {WEEK_ROWS.map(row => (
          <li key={row.index} className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5">
            <Label htmlFor={`wd-${row.index}`} className="font-medium text-gray-900 min-w-[120px]">
              {row.label}
            </Label>
            <Select
              value={workWeek[row.index]}
              onValueChange={v => {
                leaveActions.setWorkDay(row.index, v as WorkDayType);
                toast.success(`${row.label} set to ${DAY_TYPE_LABEL[v as WorkDayType]}`);
              }}
              disabled={readOnly}
            >
              <SelectTrigger id={`wd-${row.index}`} className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(DAY_TYPE_LABEL) as WorkDayType[]).map(t => (
                  <SelectItem key={t} value={t}>
                    {DAY_TYPE_LABEL[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </li>
        ))}
      </ul>
      <div className="px-5 py-3 border-t bg-gray-50 text-sm">
        <span className="text-gray-600">Working days per week: </span>
        <span className="font-semibold text-gray-900 tabular-nums">{total.toFixed(1)}</span>
      </div>
    </Card>
  );
}

// ===========================================================================
// Holidays
// ===========================================================================
/**
 * Date the holiday falls on within `period`, or undefined if it doesn't.
 * Recurring holidays are projected onto the period's year(s) — consistent with
 * the engine's holidayOn(), which matches recurring holidays on month/day in any year.
 */
function dateInPeriod(h: Holiday, period: LeavePeriod): string | undefined {
  if (!h.isRecurring) return h.date >= period.start && h.date <= period.end ? h.date : undefined;
  const md = h.date.slice(5);
  const years = new Set([Number(period.start.slice(0, 4)), Number(period.end.slice(0, 4))]);
  for (const y of years) {
    const candidate = `${y}-${md}`;
    const d = parseISO(candidate);
    // skip e.g. 29 Feb in a non-leap year
    if (!isValid(d) || format(d, 'yyyy-MM-dd') !== candidate) continue;
    if (candidate >= period.start && candidate <= period.end) return candidate;
  }
  return undefined;
}

type HolidayForm = {
  name: string;
  date: string;
  length: 'full' | 'half';
  isRecurring: boolean;
  /** Manual 5.5.1: allows going over 16 holidays a year. Write-only on the server. */
  federalGovernmentDesignation: boolean;
};
const emptyHolidayForm: HolidayForm = { name: '', date: '', length: 'full', isRecurring: false, federalGovernmentDesignation: false };
/** "not to exceed 16 days per year unless the Federal Government's designation exceeds" (5.5.1). */
const PUBLIC_HOLIDAYS_MAX_PER_YEAR = 16;

function HolidaysTab({ readOnly }: { readOnly: boolean }) {
  const { holidays, periodConfig } = useLeaveState();
  const options = getPeriodOptions(periodConfig);
  const current = getPeriodFor(periodConfig);
  const [periodStart, setPeriodStart] = useState(current.start);
  const period = options.find(p => p.start === periodStart) ?? current;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [form, setForm] = useState<HolidayForm>(emptyHolidayForm);
  const [formError, setFormError] = useState<string>();
  const [pendingDelete, setPendingDelete] = useState<Holiday | null>(null);

  const rows = useMemo(
    () =>
      holidays
        .map(h => ({ holiday: h, date: dateInPeriod(h, period) }))
        .filter((r): r is { holiday: Holiday; date: string } => !!r.date)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [holidays, period]
  );

  const openAdd = () => {
    setForm(emptyHolidayForm);
    setEditingId(undefined);
    setFormError(undefined);
    setDialogOpen(true);
  };
  const openEdit = (h: Holiday) => {
    setForm({ name: h.name, date: h.date, length: h.length, isRecurring: h.isRecurring, federalGovernmentDesignation: false });
    setEditingId(h.id);
    setFormError(undefined);
    setDialogOpen(true);
  };
  const save = async () => {
    const err = await leaveActions.saveHoliday({ id: editingId, ...form });
    if (err) return setFormError(err);
    toast.success(editingId ? 'Holiday updated' : `Holiday “${form.name.trim()}” added`);
    setDialogOpen(false);
  };
  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const err = await leaveActions.deleteHoliday(pendingDelete.id);
    if (err) toast.error(err);
    else toast.success(`Holiday “${pendingDelete.name}” deleted`);
    setPendingDelete(null);
  };

  const holidayPage = usePaged(rows);
  const holidayDays = rows.reduce((n, r) => n + (r.holiday.length === 'half' ? 0.5 : 1), 0);
  const overCap = holidayDays > PUBLIC_HOLIDAYS_MAX_PER_YEAR;
  const holidayColumns: ColumnDef<{ holiday: Holiday; date: string }>[] = [
    { id: 'name', header: 'Name', cell: ({ row }) => <span className="font-medium text-gray-900">{row.original.holiday.name}</span> },
    { id: 'date', header: 'Date', cell: ({ row }) => format(parseISO(row.original.date), 'EEE, dd MMM yyyy') },
    { id: 'length', header: 'Full/Half Day', cell: ({ row }) => (row.original.holiday.length === 'full' ? 'Full Day' : 'Half Day') },
    {
      id: 'recurring',
      header: () => (
        <span className="inline-flex items-center gap-1">
          Repeats Annually <InfoTip label="Repeats Annually" content={leaveHelp.holidayRecurring} />
        </span>
      ),
      cell: ({ row }) => (row.original.holiday.isRecurring ? 'Yes' : 'No'),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const h = row.original.holiday;
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" className="flex gap-2 py-6" disabled={readOnly} aria-label="Row actions">
                <MoreOptionsHorizontalIcon />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-fit">
              <div className="flex flex-col items-start justify-between gap-1">
                <Button className="w-full flex items-center justify-start gap-2" variant="ghost" onClick={() => openEdit(h)}>
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
                <Button
                  className="w-full flex items-center justify-start gap-2 text-red-500"
                  variant="ghost"
                  onClick={() => setPendingDelete(h)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        );
      },
    },
  ];

  return (
    <Card className="p-0 overflow-hidden">
      <div className="p-5 border-b flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="hol-period">Leave Period</Label>
          <Select value={period.start} onValueChange={setPeriodStart}>
            <SelectTrigger id="hol-period" className="w-full sm:w-[280px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map(p => (
                <SelectItem key={p.start} value={p.start}>
                  {periodLabel(p)}
                  {p.start === current.start ? ' (current)' : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              overCap ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-700'
            }`}
            title="AHNi observes at most 16 public holidays a year unless the Federal Government declares more (5.5.1)"
          >
            {formatDays(holidayDays)} of {PUBLIC_HOLIDAYS_MAX_PER_YEAR} holiday days
            {overCap ? ' (Federal Government designation)' : ''}
          </span>
          <Button
            onClick={openAdd}
            disabled={readOnly}
            title={readOnly ? 'Only HR can add public holidays.' : undefined}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Holiday
          </Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="text-center text-sm text-gray-500 py-8">No holidays in this leave period.</div>
      ) : (
        <div className="px-4 pb-4">
          <DataTable data={holidayPage.pageRows} columns={holidayColumns} pagination={holidayPage.pagination} />
        </div>
      )}

      <div className="px-5 py-3 border-t bg-blue-50/50 text-xs text-gray-600">
        Full-day holidays aren&apos;t deducted from leave; half-day holidays deduct at most half a day. Holidays that
        repeat annually apply on the same day every year.
      </div>

      {/* Add / edit holiday */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Holiday' : 'Add Holiday'}</DialogTitle>
            <DialogDescription>Holidays are excluded when calculating leave days.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4 py-2"
            onSubmit={e => {
              e.preventDefault();
              save();
            }}
          >
            <div className="space-y-1.5">
              <FieldLabel htmlFor="hol-name" required info={leaveHelp.holidayName}>Name</FieldLabel>
              <Input
                id="hol-name"
                value={form.name}
                onChange={e => {
                  setForm({ ...form, name: e.target.value });
                  setFormError(undefined);
                }}
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="hol-date" required info={leaveHelp.holidayDate}>Date</FieldLabel>
              <Input
                id="hol-date"
                type="date"
                value={form.date}
                onChange={e => {
                  setForm({ ...form, date: e.target.value });
                  setFormError(undefined);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <FieldLabel info={leaveHelp.holidayLength}>Full Day / Half Day</FieldLabel>
              <RadioGroup
                value={form.length}
                onValueChange={v => setForm({ ...form, length: v as 'full' | 'half' })}
                className="flex gap-6"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="full" id="hol-full" />
                  <Label htmlFor="hol-full" className="font-normal">
                    Full Day
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="half" id="hol-half" />
                  <Label htmlFor="hol-half" className="font-normal">
                    Half Day
                  </Label>
                </div>
              </RadioGroup>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="hol-recurring"
                checked={form.isRecurring}
                onCheckedChange={v => {
                  setForm({ ...form, isRecurring: v === true });
                  setFormError(undefined);
                }}
              />
              <FieldLabel htmlFor="hol-recurring" className="font-normal" info={leaveHelp.holidayRecurring}>Repeats annually</FieldLabel>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="hol-federal"
                  checked={form.federalGovernmentDesignation}
                  onCheckedChange={v => {
                    setForm({ ...form, federalGovernmentDesignation: v === true });
                    setFormError(undefined);
                  }}
                />
                <Label htmlFor="hol-federal" className="font-normal">
                  Federal Government designation
                </Label>
              </div>
              <p className="pl-6 text-xs text-gray-500">
                AHNi observes at most 16 public holidays a year unless the Federal Government declares more (5.5.1). Tick
                this to record a holiday beyond 16.
              </p>
            </div>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingId ? 'Save' : 'Add Holiday'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete holiday */}
      <ConfirmationDialog
        open={!!pendingDelete}
        title={`Delete “${pendingDelete?.name ?? ''}”?`}
        description={`${pendingDelete?.isRecurring ? 'This holiday repeats annually — deleting it removes it from every year. ' : ''}Existing leave requests keep their calculated days; new requests on this date will be counted as working days.`}
        onCancel={() => setPendingDelete(null)}
        onOk={confirmDelete}
      />
    </Card>
  );
}
