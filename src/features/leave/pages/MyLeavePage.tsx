/**
 * My Leave — OrangeHRM "Leave → My Leave".
 * The current user's own leave requests, with date / status / type filters
 * and self-service cancellation of pending or scheduled days.
 */

'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { CalendarDays, Eye, Plus, RotateCcw, XCircle } from 'lucide-react';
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
  formatDays,
  hasStatus,
  requestDays,
  sumDays,
} from '../lib/leaveEngine';
import {
  actionableDays,
  currentPeriod,
  employeeName,
  leaveActions,
  leaveTypeById,
  useCurrentUser,
  useLeaveReady,
  useLeaveState,
} from '../store/leaveStore';
import { LeaveTypeLabel, RequestStatusSummary } from '../components/LeaveStatus';
import type { LeaveDisplayStatus, LeaveRequest } from '../types';
import { FieldLabel } from '@/components/ui/info-tip';
import { leaveHelp } from '@/content/fieldHelp/leave';

const FILTER_STATUSES: LeaveDisplayStatus[] = ['pending', 'scheduled', 'taken', 'rejected', 'cancelled'];
const DEFAULT_STATUSES: LeaveDisplayStatus[] = ['pending', 'scheduled', 'taken'];

const fmtDate = (d: string) => format(parseISO(d), 'EEE, dd MMM yyyy');

/** "Mon, 16 Nov 2026 – Fri, 20 Nov 2026", or a single date plus its duration when partial. */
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

export function MyLeavePage() {
  const ready = useLeaveReady();
  const user = useCurrentUser();
  if (!ready) return <div className="min-h-[400px]" />;
  // Re-mount per user so filter defaults (period, employee) are recomputed from hydrated data.
  return <MyLeavePageContent key={user.id} />;
}

function MyLeavePageContent() {
  const state = useLeaveState();
  const user = useCurrentUser();
  const period = currentPeriod(state);

  const [fromDate, setFromDate] = useState(period.start);
  const [toDate, setToDate] = useState(period.end);
  const [statuses, setStatuses] = useState<LeaveDisplayStatus[]>(DEFAULT_STATUSES);
  const [typeId, setTypeId] = useState('all');

  const [cancelTarget, setCancelTarget] = useState<LeaveRequest | null>(null);
  const [cancelComment, setCancelComment] = useState('');

  const resetFilters = () => {
    setFromDate(period.start);
    setToDate(period.end);
    setStatuses(DEFAULT_STATUSES);
    setTypeId('all');
  };

  const toggleStatus = (s: LeaveDisplayStatus, on: boolean) =>
    setStatuses(prev => (on ? [...prev, s] : prev.filter(x => x !== s)));

  const mine = useMemo(() => state.requests.filter(r => r.employeeId === user.id), [state.requests, user.id]);

  const rows = useMemo(
    () =>
      mine
        .filter(r => statuses.some(s => hasStatus(r, s)))
        .filter(r => (!fromDate || r.toDate >= fromDate) && (!toDate || r.fromDate <= toDate))
        .filter(r => typeId === 'all' || r.leaveTypeId === typeId)
        .sort((a, b) => b.fromDate.localeCompare(a.fromDate) || b.createdAt.localeCompare(a.createdAt)),
    [mine, statuses, fromDate, toDate, typeId]
  );

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    const days = sumDays(actionableDays(cancelTarget, 'cancel'));
    const n = await leaveActions.actOnDays(cancelTarget.id, 'cancel', user.id, { comment: cancelComment });
    if (n > 0) toast.success(`Cancelled ${formatDays(days)} day(s)`);
    else toast.error(leaveActions.lastError || 'Nothing to cancel on this request');
    setCancelTarget(null);
    setCancelComment('');
  };

  const { pageRows, pagination } = usePaged(rows);

  const columns: ColumnDef<LeaveRequest>[] = [
    {
      id: 'dates',
      header: 'Date(s)',
      cell: ({ row }) => {
        const label = dateRangeLabel(row.original);
        return (
          <div>
            <div className="font-medium text-gray-900">{label.main}</div>
            {label.sub && <div className="text-xs text-gray-500">{label.sub}</div>}
          </div>
        );
      },
    },
    {
      id: 'type',
      header: 'Leave Type',
      cell: ({ row }) => <LeaveTypeLabel type={leaveTypeById(state, row.original.leaveTypeId)} />,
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
      id: 'approver',
      header: 'Approver',
      cell: ({ row }) => employeeName(row.original.approverId),
    },
    {
      id: 'comments',
      header: 'Comments',
      size: 240,
      cell: ({ row }) => {
        const r = row.original;
        const latest = r.comments[r.comments.length - 1];
        return latest ? (
          <div className="max-w-[240px]">
            <span className="text-xs text-gray-500 tabular-nums">
              {r.comments.length} comment{r.comments.length === 1 ? '' : 's'}
            </span>
            <p className="truncate text-gray-700" title={latest.text}>
              {latest.text}
            </p>
          </div>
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
        const canCancelRow = actionableDays(r, 'cancel').length > 0;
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
                {canCancelRow && (
                  <Button
                    className="w-full flex items-center justify-start gap-2 text-red-500"
                    variant="ghost"
                    onClick={() => {
                      setCancelComment('');
                      setCancelTarget(r);
                    }}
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <CalendarDays className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">My Leave</h1>
          </div>
          <p className="text-sm text-gray-600">Your leave requests, their status and approver comments.</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/leave/apply">
            <Plus className="h-4 w-4 mr-2" />
            Apply Leave
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="ml-from" info={leaveHelp.dateRange}>From Date</FieldLabel>
            <Input id="ml-from" type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ml-to">To Date</Label>
            <Input id="ml-to" type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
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
          </div>
          <Button variant="outline" onClick={resetFilters}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
        </div>
      </Card>

      {/* Table */}
      {mine.length === 0 ? (
        <Card className="p-10 text-center">
          <CalendarDays className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="font-medium text-gray-900">You haven&apos;t applied for any leave yet</p>
          <p className="text-sm text-gray-500 mt-1 mb-4">Requests you submit will show up here with their status.</p>
          <Button asChild>
            <Link href="/dashboard/leave/apply">
              <Plus className="h-4 w-4 mr-2" />
              Apply Leave
            </Link>
          </Button>
        </Card>
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b text-sm text-gray-600">
            <span className="tabular-nums">{rows.length}</span> record{rows.length === 1 ? '' : 's'} found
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
      )}

      {/* Cancel confirmation */}
      <AlertDialog open={!!cancelTarget} onOpenChange={o => !o && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel leave?</AlertDialogTitle>
            <AlertDialogDescription>
              {cancelTarget && (
                <>
                  {formatDays(sumDays(actionableDays(cancelTarget, 'cancel')))} pending/scheduled day(s) of{' '}
                  {leaveTypeById(state, cancelTarget.leaveTypeId)?.name ?? 'leave'} ({dateRangeLabel(cancelTarget).main})
                  will be cancelled and returned to your balance. Days already taken are not affected.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="ml-cancel-comment">Comment (optional)</Label>
            <Textarea
              id="ml-cancel-comment"
              value={cancelComment}
              onChange={e => setCancelComment(e.target.value)}
              placeholder="e.g. Plans changed"
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep leave</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={confirmCancel}>
              Cancel leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
