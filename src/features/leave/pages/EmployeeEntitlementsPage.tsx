/**
 * Employee Entitlements (admin)
 * OrangeHRM "Leave → Entitlements → Employee Entitlements".
 *
 * Lists the entitlements of one employee for a leave period, with usage
 * (pending / scheduled / taken / available) from the leave engine.
 */

'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, CalendarCheck, Pencil, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
import { formatDays, getPeriodOptions, periodLabel } from '../lib/leaveEngine';
import {
  currentPeriod,
  employees,
  getEmployee,
  isAdmin,
  leaveActions,
  leaveTypeById,
  useCurrentUser,
  useLeaveReady,
  useLeaveState, balanceFor, serverBalanceFor } from '../store/leaveStore';
import { AnnualAccrual } from '../components/AnnualAccrual';
import type { Entitlement, LeaveBalance, LeaveType } from '../types';
import { FieldLabel } from '@/components/ui/info-tip';
import { leaveHelp } from '@/content/fieldHelp/leave';

const fmtDate = (d: string) => format(parseISO(d), 'dd MMM yyyy');
type Row = { entitlement: Entitlement; type: LeaveType | undefined; balance: LeaveBalance };
const used = (b: LeaveBalance) => Math.round((b.pending + b.scheduled + b.taken) * 100) / 100;

function AdminOnlyCard() {
  return (
    <Card className="p-8 text-center max-w-xl mx-auto">
      <ShieldAlert className="h-10 w-10 text-amber-500 mx-auto mb-3" />
      <h2 className="text-lg font-semibold text-gray-900">Only HR admins can manage entitlements</h2>
      <p className="text-sm text-gray-600 mt-1">Only HR can manage entitlements. Your own are on My Entitlements.</p>
    </Card>
  );
}

export function EmployeeEntitlementsPage() {
  const ready = useLeaveReady();
  const state = useLeaveState();
  const user = useCurrentUser();
  const router = useRouter();
  const params = useSearchParams();

  const periods = useMemo(() => getPeriodOptions(state.periodConfig), [state.periodConfig]);
  const defaultPeriodStart = currentPeriod(state).start;

  const paramEmployee = params?.get('employee');
  const paramType = params?.get('type');
  const [employeeId, setEmployeeId] = useState<string>(
    paramEmployee && getEmployee(paramEmployee) ? paramEmployee : employees[0]?.id ?? ''
  );
  const [typeFilter, setTypeFilter] = useState<string>(paramType || 'all');
  const [periodStart, setPeriodStart] = useState<string>(defaultPeriodStart);
  const period = periods.find(p => p.start === periodStart) ?? periods[1];

  // Edit dialog
  const [editing, setEditing] = useState<Entitlement | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState<string>();
  // Delete dialog
  const [deleting, setDeleting] = useState<Entitlement | null>(null);

  const rows = useMemo((): Row[] => {
    return state.entitlements
      .filter(
        e =>
          e.employeeId === employeeId &&
          e.periodStart === period.start &&
          (typeFilter === 'all' || e.leaveTypeId === typeFilter)
      )
      .map(e => ({
        entitlement: e,
        type: leaveTypeById(state, e.leaveTypeId),
        balance: balanceFor(state, employeeId, e.leaveTypeId, period),
      }))
      .sort((a, b) => (a.type?.name ?? '').localeCompare(b.type?.name ?? ''));
  }, [state, employeeId, typeFilter, period]);

  // Totals: usage counted once per leave type (balance aggregates every entitlement of the type).
  const totals = useMemo(() => {
    const seen = new Set<string>();
    const t = { days: 0, pending: 0, scheduled: 0, taken: 0, available: 0 };
    for (const r of rows) {
      t.days += r.entitlement.days;
      if (seen.has(r.entitlement.leaveTypeId)) continue;
      seen.add(r.entitlement.leaveTypeId);
      t.pending += r.balance.pending;
      t.scheduled += r.balance.scheduled;
      t.taken += r.balance.taken;
      t.available += r.balance.available;
    }
    return t;
  }, [rows]);

  const { pageRows, pagination } = usePaged(rows);

  if (!ready) return null;
  if (!isAdmin(user)) return <AdminOnlyCard />;

  const employee = getEmployee(employeeId);

  const openEdit = (e: Entitlement) => {
    setEditing(e);
    setEditValue(String(e.days));
    setEditError(undefined);
  };
  const editingBalance = editing
    ? balanceFor(state, editing.employeeId, editing.leaveTypeId, period)
    : undefined;
  const editNum = Number(editValue);
  const editBelowUsage = editingBalance && editValue !== '' && !Number.isNaN(editNum) && editNum < used(editingBalance);

  const saveEdit = async () => {
    if (!editing) return;
    if (editValue.trim() === '' || Number.isNaN(editNum)) return setEditError('Enter a number of days');
    const error = await leaveActions.updateEntitlement(editing.id, editNum);
    if (error) return setEditError(error);
    toast.success(`Entitlement updated to ${formatDays(editNum)} day(s)`);
    setEditing(null);
  };

  const deletingBalance = deleting
    ? balanceFor(state, deleting.employeeId, deleting.leaveTypeId, period)
    : undefined;
  const confirmDelete = async () => {
    if (!deleting) return;
    const error = await leaveActions.deleteEntitlement(deleting.id);
    if (error) toast.error(error);
    else toast.success('Entitlement deleted');
    setDeleting(null);
  };

  const addHref = () => {
    const q = new URLSearchParams({ employee: employeeId });
    if (typeFilter !== 'all') q.set('type', typeFilter);
    return `/dashboard/leave/entitlements/add?${q.toString()}`;
  };

  const num = (v: number, strong = false) => (
    <span className={`tabular-nums ${strong ? 'font-medium' : ''} ${v < 0 ? 'text-red-600' : ''}`}>{formatDays(v)}</span>
  );
  const columns: ColumnDef<Row>[] = [
    {
      id: 'type',
      header: 'Leave Type',
      cell: ({ row }) => <LeaveTypeLabel type={row.original.type} className="font-medium text-gray-900" />,
      footer: () => 'Total',
    },
    { id: 'kind', header: 'Entitlement Type', cell: () => 'Added' },
    { id: 'from', header: 'Valid From', cell: ({ row }) => fmtDate(row.original.entitlement.periodStart) },
    { id: 'to', header: 'Valid To', cell: ({ row }) => fmtDate(row.original.entitlement.periodEnd) },
    {
      id: 'days',
      header: 'Days',
      cell: ({ row }) => num(row.original.entitlement.days, true),
      footer: () => num(totals.days),
    },
    {
      id: 'pending',
      header: 'Pending',
      cell: ({ row }) => num(row.original.balance.pending),
      footer: () => num(totals.pending),
    },
    {
      id: 'scheduled',
      header: 'Scheduled',
      cell: ({ row }) => num(row.original.balance.scheduled),
      footer: () => num(totals.scheduled),
    },
    {
      id: 'taken',
      header: 'Taken',
      cell: ({ row }) => num(row.original.balance.taken),
      footer: () => num(totals.taken),
    },
    {
      id: 'available',
      header: 'Available',
      cell: ({ row }) => num(row.original.balance.available, true),
      footer: () => num(totals.available, true),
    },
    {
      id: 'earned',
      header: 'Earned (Annual)',
      cell: ({ row }) => {
        const sb = serverBalanceFor(state, employeeId, row.original.entitlement.leaveTypeId, period);
        return sb && (sb.accrued !== undefined || sb.carriedForward > 0) ? (
          <div className="min-w-[180px]">
            <AnnualAccrual balance={sb} compact />
          </div>
        ) : (
          <span className="text-gray-400">-</span>
        );
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const e = row.original.entitlement;
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" className="flex gap-2 py-6" aria-label="Entitlement actions">
                <MoreOptionsHorizontalIcon />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-fit">
              <div className="flex flex-col items-start justify-between gap-1">
                <Button className="w-full flex items-center justify-start gap-2" variant="ghost" onClick={() => openEdit(e)}>
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
                <Button
                  className="w-full flex items-center justify-start gap-2 text-red-500"
                  variant="ghost"
                  onClick={() => setDeleting(e)}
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <CalendarCheck className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">Employee Entitlements</h1>
          </div>
          <p className="text-sm text-gray-600">View and adjust the leave days each employee is entitled to per leave period.</p>
        </div>
        <Button onClick={() => router.push(addHref())}>
          <Plus className="h-4 w-4 mr-2" />
          Add Entitlement
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label>Employee <span className="text-red-500">*</span></Label>
            <Select value={employeeId} onValueChange={setEmployeeId}>
              <SelectTrigger>
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                {employees.map(e => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name} <span className="text-gray-400">({e.employeeNo})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Leave Type</Label>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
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
            <FieldLabel info={leaveHelp.entitlementPeriod}>Leave Period</FieldLabel>
            <Select value={period.start} onValueChange={setPeriodStart}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {periods.map(p => (
                  <SelectItem key={p.start} value={p.start}>
                    {periodLabel(p)}
                    {p.start === defaultPeriodStart && ' (current)'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm text-gray-700">
            <span className="font-medium text-gray-900">{employee?.name}</span>
            {employee && <span className="text-gray-500"> · {employee.jobTitle} · {employee.department}</span>}
          </div>
          <div className="text-xs text-gray-500">
            {rows.length} record{rows.length === 1 ? '' : 's'} found
          </div>
        </div>
        {rows.length === 0 ? (
          <div className="text-center text-sm text-gray-500 py-10">
            No entitlements for this employee in the selected period.{' '}
            <button type="button" className="text-blue-600 hover:underline" onClick={() => router.push(addHref())}>
              Add one
            </button>
          </div>
        ) : (
          <div className="px-4 pb-4">
            <DataTable data={pageRows} columns={columns} pagination={pagination} footer />
          </div>
        )}
      </Card>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Entitlement</DialogTitle>
            <DialogDescription>
              {employee?.name} · {leaveTypeById(state, editing?.leaveTypeId)?.name} · {periodLabel(period)}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={ev => {
              ev.preventDefault();
              saveEdit();
            }}
          >
            <div className="space-y-1.5">
              <FieldLabel htmlFor="edit-days" info={leaveHelp.entitlementDays}>Entitlement (days)</FieldLabel>
              <Input
                id="edit-days"
                type="number"
                min={0}
                max={365}
                step={0.5}
                value={editValue}
                onChange={ev => {
                  setEditValue(ev.target.value);
                  setEditError(undefined);
                }}
                className={editError ? 'border-red-500 ring-1 ring-red-500' : ''}
                autoFocus
              />
              {editError && <p className="text-xs text-red-600">{editError}</p>}
            </div>
            {editingBalance && (
              <p className="text-xs text-gray-500">
                Already used: <span className="tabular-nums">{formatDays(used(editingBalance))}</span> day(s) (pending{' '}
                {formatDays(editingBalance.pending)}, scheduled {formatDays(editingBalance.scheduled)}, taken{' '}
                {formatDays(editingBalance.taken)})
              </p>
            )}
            {editBelowUsage && editingBalance && (
              <div className="flex gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  The new value is less than the {formatDays(used(editingBalance))} day(s) already used — the balance
                  will go negative ({formatDays(editNum - used(editingBalance))}).
                </span>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete dialog */}
      <ConfirmationDialog
        open={!!deleting}
        title="Delete entitlement?"
        description={
          `${formatDays(deleting?.days ?? 0)} day(s) of ${leaveTypeById(state, deleting?.leaveTypeId)?.name ?? 'leave'} for ${employee?.name ?? 'this employee'} (${periodLabel(period)}) will be removed.` +
          (deletingBalance && used(deletingBalance) > 0
            ? ` Note: ${formatDays(used(deletingBalance))} day(s) of this leave type are already pending, scheduled or taken. The balance after deleting will be ${formatDays(deletingBalance.available - (deleting?.days ?? 0))} day(s).`
            : '')
        }
        onCancel={() => setDeleting(null)}
        onOk={confirmDelete}
      />
    </div>
  );
}
