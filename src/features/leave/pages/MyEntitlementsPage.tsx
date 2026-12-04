/**
 * My Entitlements (everyone)
 * OrangeHRM "Leave → Entitlements → My Entitlements".
 *
 * Read-only view of the current user's entitlements and balances for a leave period.
 */

'use client';

import { useMemo, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import DataTable from '@/components/Table/DataTable';
import { ColumnDef } from '@tanstack/react-table';
import { usePaged } from '../lib/usePaged';
import type { Entitlement, LeaveBalance, LeaveType } from '../types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LeaveTypeLabel } from '../components/LeaveStatus';
import { formatDays, getPeriodOptions, periodLabel } from '../lib/leaveEngine';
import { currentPeriod, leaveTypeById, useCurrentUser, useLeaveReady, useLeaveState, balanceFor, serverBalanceFor } from '../store/leaveStore';
import { AnnualAccrual } from '../components/AnnualAccrual';

const fmtDate = (d: string) => format(parseISO(d), 'dd MMM yyyy');

type Row = {
  entitlement: Entitlement;
  type: LeaveType | undefined;
  balance: LeaveBalance;
};

export function MyEntitlementsPage() {
  const ready = useLeaveReady();
  const state = useLeaveState();
  const user = useCurrentUser();

  const periods = useMemo(() => getPeriodOptions(state.periodConfig), [state.periodConfig]);
  const currentStart = currentPeriod(state).start;
  const [periodStart, setPeriodStart] = useState(currentStart);
  const period = periods.find(p => p.start === periodStart) ?? periods[1];

  const rows = useMemo((): Row[] => {
    return state.entitlements
      .filter(e => e.employeeId === user.id && e.periodStart === period.start)
      .map(e => ({
        entitlement: e,
        type: leaveTypeById(state, e.leaveTypeId),
        balance: balanceFor(state, user.id, e.leaveTypeId, period),
      }))
      .sort((a, b) => (a.type?.name ?? '').localeCompare(b.type?.name ?? ''));
  }, [state, user.id, period]);

  // One card per leave type (balance already aggregates all entitlements of the type).
  const cards = useMemo(() => {
    const seen = new Set<string>();
    return rows.filter(r => (seen.has(r.entitlement.leaveTypeId) ? false : (seen.add(r.entitlement.leaveTypeId), true)));
  }, [rows]);

  const totals = useMemo(() => {
    const t = { entitled: 0, pending: 0, scheduled: 0, taken: 0, available: 0 };
    for (const c of cards) {
      t.entitled += c.balance.entitled;
      t.pending += c.balance.pending;
      t.scheduled += c.balance.scheduled;
      t.taken += c.balance.taken;
      t.available += c.balance.available;
    }
    return t;
  }, [cards]);

  const { pageRows, pagination } = usePaged(rows);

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
    { id: 'from', header: 'Valid From', cell: ({ row }) => fmtDate(row.original.entitlement.periodStart) },
    { id: 'to', header: 'Valid To', cell: ({ row }) => fmtDate(row.original.entitlement.periodEnd) },
    {
      id: 'entitled',
      header: 'Entitled',
      cell: ({ row }) => num(row.original.entitlement.days),
      footer: () => num(totals.entitled),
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
  ];

  if (!ready) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <CalendarCheck className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">My Entitlements</h1>
          </div>
          <p className="text-sm text-gray-600">Your leave entitlements and remaining balance. The leave year is the calendar year (1 January - 31 December, Manual 5.5.1).</p>
        </div>
        <div className="space-y-1.5 w-full sm:w-auto">
          <Label>Leave Period</Label>
          <Select value={period.start} onValueChange={setPeriodStart}>
            <SelectTrigger className="sm:w-[280px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {periods.map(p => (
                <SelectItem key={p.start} value={p.start}>
                  {periodLabel(p)}
                  {p.start === currentStart && ' (current)'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Balance cards */}
      {cards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {cards.map(({ entitlement, type, balance }) => {
            const usedDays = balance.pending + balance.scheduled + balance.taken;
            const pct = balance.entitled > 0 ? Math.min(100, (usedDays / balance.entitled) * 100) : usedDays > 0 ? 100 : 0;
            return (
              <Card key={entitlement.leaveTypeId} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <LeaveTypeLabel type={type} className="text-sm font-medium text-gray-900" />
                </div>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span
                    className={`text-3xl font-bold tabular-nums ${balance.available < 0 ? 'text-red-600' : 'text-gray-900'}`}
                  >
                    {formatDays(balance.available)}
                  </span>
                  <span className="text-sm text-gray-500">available</span>
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  of <span className="tabular-nums">{formatDays(balance.entitled)}</span> entitled
                </div>
                <div className="mt-3 h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: type?.color ?? '#2563eb' }}
                  />
                </div>
                <div className="mt-1.5 text-xs text-gray-500 tabular-nums">
                  {formatDays(usedDays)} used
                  {balance.pending > 0 && <> · {formatDays(balance.pending)} pending</>}
                </div>
                <AnnualAccrual balance={serverBalanceFor(state, user.id, entitlement.leaveTypeId, period)} />
              </Card>
            );
          })}
        </div>
      )}

      {/* Table */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 py-3 border-b text-sm text-gray-700">
          <span className="font-medium text-gray-900">{user.name}</span>
          <span className="text-gray-500"> · {periodLabel(period)}</span>
        </div>
        {rows.length === 0 ? (
          <div className="text-center text-sm text-gray-500 py-10">
            You have no leave entitlements for this period. Contact HR if you think this is wrong.
          </div>
        ) : (
          <div className="px-4 pb-4">
            <DataTable data={pageRows} columns={columns} pagination={pagination} footer />
          </div>
        )}
      </Card>
    </div>
  );
}
