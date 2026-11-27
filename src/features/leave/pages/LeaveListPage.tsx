/**
 * Leave List — OrangeHRM "Leave → Leave List" (approver view).
 * Supervisors see their direct reports' requests; HR admin sees everyone.
 * Approve / reject / cancel whole requests, one at a time or in bulk.
 */

'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { CalendarCheck, Check, ClipboardList, Clock, Eye, RotateCcw, UserX, Users, X, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import DataTable from '@/components/Table/DataTable';
import MoreOptionsHorizontalIcon from '@/components/icons/MoreOptionsHorizontalIcon';
import { ColumnDef } from '@tanstack/react-table';
import { usePaged } from '../lib/usePaged';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DAY_LENGTH_LABEL,
  STATUS_LABEL,
  displayStatus,
  formatDays,
  hasStatus,
  requestDays,
  sumDays,
  todayStr,
} from '../lib/leaveEngine';
import {
  actionableDays,
  balanceFor,
  canApprove,
  canCancel,
  currentPeriod,
  employeeName,
  getEmployee,
  leaveActions,
  leaveTypeById,
  subordinatesOf,
  useCurrentUser,
  useLeaveReady,
  useLeaveState,
  type DayAction,
} from '../store/leaveStore';
import { LeaveTypeLabel, RequestStatusSummary } from '../components/LeaveStatus';
import type { LeaveDisplayStatus, LeaveRequest } from '../types';
import { FieldLabel, InfoTip } from '@/components/ui/info-tip';
import { leaveHelp } from '@/content/fieldHelp/leave';

const FILTER_STATUSES: LeaveDisplayStatus[] = ['pending', 'scheduled', 'taken', 'rejected', 'cancelled'];
const DEFAULT_STATUSES: LeaveDisplayStatus[] = ['pending'];

const fmtDate = (d: string) => format(parseISO(d), 'EEE, dd MMM yyyy');

function dateRangeLabel(req: LeaveRequest): { main: string; sub?: string } {
  if (req.fromDate !== req.toDate) return { main: `${fmtDate(req.fromDate)} – ${fmtDate(req.toDate)}` };
  const day = req.days[0];
  if (!day || day.length === 'full') return { main: fmtDate(req.fromDate) };
  const sub =
    day.length === 'specify_time' && day.startTime && day.endTime
      ? `${day.startTime}–${day.endTime}`
      : DAY_LENGTH_LABEL[day.length];
  return { main: fmtDate(req.fromDate), sub };
}

const ACTION_COPY: Record<DayAction, { verb: string; past: string; button: string; className: string }> = {
  approve: { verb: 'Approve', past: 'Approved', button: 'Approve', className: 'bg-green-600 hover:bg-green-700' },
  reject: { verb: 'Reject', past: 'Rejected', button: 'Reject', className: 'bg-red-600 hover:bg-red-700' },
  cancel: { verb: 'Cancel', past: 'Cancelled', button: 'Cancel leave', className: 'bg-red-600 hover:bg-red-700' },
};

type PendingAction = { action: DayAction; requests: LeaveRequest[]; bulk: boolean };

export function LeaveListPage() {
  const ready = useLeaveReady();
  const user = useCurrentUser();
  if (!ready) return <div className="min-h-[400px]" />;
  // Re-mount per user so filter defaults (period, employee) are recomputed from hydrated data.
  return <LeaveListPageContent key={user.id} />;
}

function LeaveListPageContent() {
  const state = useLeaveState();
  const user = useCurrentUser();
  const period = currentPeriod(state);
  const today = todayStr();

  const scope = useMemo(() => subordinatesOf(user), [user]);
  const scopeIds = useMemo(() => new Set(scope.map(e => e.id)), [scope]);
  const departments = useMemo(() => [...new Set(scope.map(e => e.department).filter(Boolean))].sort(), [scope]);

  const [fromDate, setFromDate] = useState(period.start);
  const [toDate, setToDate] = useState(period.end);
  const [statuses, setStatuses] = useState<LeaveDisplayStatus[]>(DEFAULT_STATUSES);
  const [typeId, setTypeId] = useState('all');
  const [employeeId, setEmployeeId] = useState('all');
  const [department, setDepartment] = useState('all');

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [comment, setComment] = useState('');

  const resetFilters = () => {
    setFromDate(period.start);
    setToDate(period.end);
    setStatuses(DEFAULT_STATUSES);
    setTypeId('all');
    setEmployeeId('all');
    setDepartment('all');
  };
  const toggleStatus = (s: LeaveDisplayStatus, on: boolean) =>
    setStatuses(prev => (on ? [...prev, s] : prev.filter(x => x !== s)));

  const scoped = useMemo(() => state.requests.filter(r => scopeIds.has(r.employeeId)), [state.requests, scopeIds]);

  const rows = useMemo(
    () =>
      scoped
        .filter(r => statuses.some(s => hasStatus(r, s)))
        // requests still waiting for a decision show whatever their dates
        .filter(
          r =>
            (statuses.includes('pending') && actionableDays(r, 'approve').length > 0) ||
            ((!fromDate || r.toDate >= fromDate) && (!toDate || r.fromDate <= toDate))
        )
        .filter(r => typeId === 'all' || r.leaveTypeId === typeId)
        .filter(r => employeeId === 'all' || r.employeeId === employeeId)
        .filter(r => department === 'all' || getEmployee(r.employeeId)?.department === department)
        .sort((a, b) => b.fromDate.localeCompare(a.fromDate) || b.createdAt.localeCompare(a.createdAt)),
    [scoped, statuses, fromDate, toDate, typeId, employeeId, department]
  );

  // Summary cards
  const stats = useMemo(() => {
    const month = today.slice(0, 7);
    let pendingRequests = 0;
    let pendingDays = 0;
    let scheduledMonthDays = 0;
    const onLeaveToday = new Set<string>();
    for (const r of scoped) {
      const p = actionableDays(r, 'approve');
      if (p.length) {
        pendingRequests++;
        pendingDays += sumDays(p);
      }
      for (const d of r.days) {
        if (d.days <= 0) continue;
        const s = displayStatus(d, today);
        if ((s === 'scheduled' || s === 'taken') && d.date.slice(0, 7) === month) scheduledMonthDays += d.days;
        if ((s === 'scheduled' || s === 'taken') && d.date === today) onLeaveToday.add(r.employeeId);
      }
    }
    return { pendingRequests, pendingDays, scheduledMonthDays, onLeaveToday: onLeaveToday.size };
  }, [scoped, today]);

  const isSelectable = (r: LeaveRequest) => actionableDays(r, 'approve').length > 0 && canApprove(user, r);
  const selectableRows = rows.filter(isSelectable);
  // Only count selections that are still visible and actionable.
  const selectedRows = selectableRows.filter(r => selected.has(r.id));
  const allSelected = selectableRows.length > 0 && selectedRows.length === selectableRows.length;

  const toggleRow = (id: string, on: boolean) =>
    setSelected(prev => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const toggleAll = (on: boolean) => setSelected(on ? new Set(selectableRows.map(r => r.id)) : new Set());

  const openAction = (action: DayAction, requests: LeaveRequest[], bulk = false) => {
    setComment('');
    setPending({ action, requests, bulk });
  };

  const confirmAction = async () => {
    if (!pending) return;
    const { action, requests, bulk } = pending;
    if (action === 'reject' && !comment.trim()) {
      toast.error('Give a reason for rejecting');
      return;
    }
    let totalDays = 0;
    let count = 0;
    let firstError = '';
    for (const r of requests) {
      const days = sumDays(actionableDays(r, action));
      const n = await leaveActions.actOnDays(r.id, action, user.id, { comment });
      if (n > 0) {
        totalDays += days;
        count++;
      } else firstError ||= leaveActions.lastError;
    }
    const past = ACTION_COPY[action].past;
    if (firstError) toast.error(firstError);
    if (count === 0) {
      if (!firstError) toast.error('Nothing to update — the request(s) may have changed');
    }
    else if (!bulk && requests.length === 1)
      toast.success(`${past} ${formatDays(totalDays)} day(s) for ${employeeName(requests[0].employeeId)}`);
    else toast.success(`${past} ${formatDays(totalDays)} day(s) across ${count} request${count === 1 ? '' : 's'}`);
    if (bulk) setSelected(new Set());
    setPending(null);
    setComment('');
  };

  const { pageRows, pagination } = usePaged(rows);

  const columns: ColumnDef<LeaveRequest>[] = [
    {
      id: 'select',
      size: 40,
      header: () => (
        <Checkbox
          aria-label="Select all pending"
          checked={allSelected}
          disabled={selectableRows.length === 0}
          onCheckedChange={v => toggleAll(v === true)}
        />
      ),
      cell: ({ row }) => {
        const r = row.original;
        const selectable = isSelectable(r);
        return (
          <Checkbox
            aria-label={`Select request ${r.id}`}
            checked={selectable && selected.has(r.id)}
            disabled={!selectable}
            onCheckedChange={v => toggleRow(r.id, v === true)}
          />
        );
      },
    },
    {
      id: 'employee',
      header: 'Employee',
      cell: ({ row }) => {
        const emp = getEmployee(row.original.employeeId);
        return (
          <div>
            <div className="font-medium text-gray-900">{emp?.name ?? '—'}</div>
            {emp && (
              <div className="text-xs text-gray-500">
                {emp.employeeNo} · {emp.jobTitle}
              </div>
            )}
          </div>
        );
      },
    },
    {
      id: 'dates',
      header: 'Date(s)',
      cell: ({ row }) => {
        const label = dateRangeLabel(row.original);
        return (
          <div>
            <div>{label.main}</div>
            {label.sub && <div className="text-xs text-gray-500">{label.sub}</div>}
          </div>
        );
      },
    },
    {
      id: 'type',
      header: 'Leave Type',
      cell: ({ row }) => <LeaveTypeLabel type={leaveTypeById(state, row.original.leaveTypeId)} className="whitespace-nowrap" />,
    },
    {
      id: 'balance',
      header: () => (
        <span className="inline-flex items-center gap-1">
          Balance (Days) <InfoTip label="Leave Balance" content={leaveHelp.listBalance} align="end" />
        </span>
      ),
      cell: ({ row }) => {
        const balance = balanceFor(state, row.original.employeeId, row.original.leaveTypeId);
        return (
          <span className={`tabular-nums ${balance.available < 0 ? 'text-red-600 font-medium' : ''}`}>
            {formatDays(balance.available)}
          </span>
        );
      },
    },
    {
      id: 'days',
      header: 'Days',
      cell: ({ row }) => <span className="tabular-nums">{formatDays(requestDays(row.original))}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => <RequestStatusSummary request={row.original} />,
    },
    {
      id: 'comments',
      header: 'Comments',
      cell: ({ row }) => {
        const r = row.original;
        return r.comments.length ? (
          <span className="tabular-nums text-gray-600" title={r.comments[r.comments.length - 1].text}>
            {r.comments.length}
          </span>
        ) : (
          <span className="text-gray-400">—</span>
        );
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const r = row.original;
        const showApprove = isSelectable(r);
        const showCancel = actionableDays(r, 'cancel').length > 0 && canCancel(user, r);
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" className="flex gap-2 py-6" aria-label="Leave actions">
                <MoreOptionsHorizontalIcon />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-fit">
              <div className="flex flex-col items-start justify-between gap-1">
                <Button className="w-full flex items-center justify-start gap-2" variant="ghost" asChild>
                  <Link href={`/dashboard/leave/requests/${r.id}`}>
                    <Eye className="h-4 w-4" />
                    View
                  </Link>
                </Button>
                {showApprove && (
                  <>
                    <Button
                      className="w-full flex items-center justify-start gap-2 text-green-600"
                      variant="ghost"
                      onClick={() => openAction('approve', [r])}
                    >
                      <Check className="h-4 w-4" />
                      Approve
                    </Button>
                    <Button
                      className="w-full flex items-center justify-start gap-2 text-red-500"
                      variant="ghost"
                      onClick={() => openAction('reject', [r])}
                    >
                      <X className="h-4 w-4" />
                      Reject
                    </Button>
                  </>
                )}
                {showCancel && (
                  <Button
                    className="w-full flex items-center justify-start gap-2 text-red-500"
                    variant="ghost"
                    onClick={() => openAction('cancel', [r])}
                  >
                    <XCircle className="h-4 w-4" />
                    Cancel leave
                  </Button>
                )}
              </div>
            </PopoverContent>
          </Popover>
        );
      },
    },
  ];

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <ClipboardList className="h-6 w-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-900">Leave List</h1>
        </div>
        <p className="text-sm text-gray-600">Review, approve and reject leave for the people who report to you.</p>
      </div>
    </div>
  );

  if (scope.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        <Card className="p-10 text-center">
          <UserX className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="font-medium text-gray-900">You don&apos;t approve leave for anyone</p>
          <p className="text-sm text-gray-500 mt-1">
            Only supervisors (for their team) and HR see this list.
          </p>
        </Card>
      </div>
    );
  }

  const pendingDialogDays = pending ? sumDays(pending.requests.flatMap(r => actionableDays(r, pending.action))) : 0;

  return (
    <div className="space-y-6">
      {header}

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-600 uppercase tracking-wide">Pending Approval</p>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-amber-600 mt-1 tabular-nums">{stats.pendingRequests}</p>
          <p className="text-xs text-gray-500">requests</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-600 uppercase tracking-wide">Pending Days</p>
            <ClipboardList className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1 tabular-nums">{formatDays(stats.pendingDays)}</p>
          <p className="text-xs text-gray-500">days awaiting a decision</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-600 uppercase tracking-wide">Approved This Month</p>
            <CalendarCheck className="h-4 w-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-blue-600 mt-1 tabular-nums">{formatDays(stats.scheduledMonthDays)}</p>
          <p className="text-xs text-gray-500">scheduled + taken days in {format(parseISO(today), 'MMMM')}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-600 uppercase tracking-wide">On Leave Today</p>
            <Users className="h-4 w-4 text-green-500" />
          </div>
          <p className="text-2xl font-bold text-green-600 mt-1 tabular-nums">{stats.onLeaveToday}</p>
          <p className="text-xs text-gray-500">of {scope.length} employees</p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="ll-from" info={leaveHelp.dateRange}>From Date</FieldLabel>
            <Input id="ll-from" type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ll-to">To Date</Label>
            <Input id="ll-to" type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Leave Type</Label>
            <Select value={typeId} onValueChange={setTypeId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {state.leaveTypes.map(t => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                    {!t.isActive && ' (inactive)'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Employee</Label>
            <Select value={employeeId} onValueChange={setEmployeeId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {scope.map(e => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Department</Label>
            <Select value={department} onValueChange={setDepartment}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {departments.map(d => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <FieldLabel info={leaveHelp.statusFilter}>Show Leave with Status</FieldLabel>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {FILTER_STATUSES.map(s => (
                <label key={s} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <Checkbox checked={statuses.includes(s)} onCheckedChange={v => toggleStatus(s, v === true)} />
                  {STATUS_LABEL[s]}
                </label>
              ))}
            </div>
            {statuses.includes('pending') && (
              <p className="text-xs text-gray-500">Requests awaiting approval are shown whatever their dates.</p>
            )}
          </div>
          <Button variant="outline" onClick={resetFilters}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
        </div>
      </Card>

      {/* Table */}
      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 min-h-[52px]">
          {selectedRows.length > 0 ? (
            <>
              <span className="text-sm font-medium text-gray-900">
                <span className="tabular-nums">{selectedRows.length}</span> selected
              </span>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => openAction('approve', selectedRows, true)}>
                  <Check className="h-4 w-4 mr-1" />
                  Approve selected
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                  onClick={() => openAction('reject', selectedRows, true)}
                >
                  <X className="h-4 w-4 mr-1" />
                  Reject selected
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                  Clear
                </Button>
              </div>
            </>
          ) : (
            <span className="text-sm text-gray-600">
              <span className="tabular-nums">{rows.length}</span> record{rows.length === 1 ? '' : 's'} found
            </span>
          )}
        </div>
        {rows.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-gray-500">
            No leave matches these filters.{' '}
            <button type="button" className="text-blue-600 hover:underline" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
        ) : (
          <div className="px-4 pb-4">
            <DataTable data={pageRows} columns={columns} pagination={pagination} />
          </div>
        )}
      </Card>

      {/* Confirm approve / reject / cancel */}
      <AlertDialog open={!!pending} onOpenChange={o => !o && setPending(null)}>
        <AlertDialogContent>
          {pending && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {ACTION_COPY[pending.action].verb} {pending.requests.length > 1 ? `${pending.requests.length} requests` : 'leave'}?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {pending.requests.length === 1 ? (
                    <>
                      {ACTION_COPY[pending.action].verb} {formatDays(pendingDialogDays)} day(s) of{' '}
                      {leaveTypeById(state, pending.requests[0].leaveTypeId)?.name ?? 'leave'} for{' '}
                      {employeeName(pending.requests[0].employeeId)} ({dateRangeLabel(pending.requests[0]).main}).
                    </>
                  ) : (
                    <>
                      {ACTION_COPY[pending.action].verb} {formatDays(pendingDialogDays)} day(s) across{' '}
                      {pending.requests.length} requests (
                      {[...new Set(pending.requests.map(r => employeeName(r.employeeId)))].join(', ')}).
                    </>
                  )}
                  {pending.action === 'cancel' && ' Days already taken are not affected.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="space-y-1.5">
                <Label htmlFor="ll-comment">
                  Comment {pending.action === 'reject' ? '(recommended — tell the employee why)' : '(optional)'}
                </Label>
                <Textarea
                  id="ll-comment"
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  rows={3}
                  placeholder={pending.action === 'reject' ? 'e.g. Release week — please pick other dates' : ''}
                />
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel>Back</AlertDialogCancel>
                <AlertDialogAction className={ACTION_COPY[pending.action].className} onClick={confirmAction}>
                  {ACTION_COPY[pending.action].button}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
