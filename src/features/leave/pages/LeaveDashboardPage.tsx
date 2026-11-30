/**
 * Leave dashboard — keeps the existing AHNi layout (welcome banner, stat cards,
 * quick actions, balance cards, recent requests) on top of OrangeHRM rules.
 */

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { format, parseISO } from 'date-fns';
import {
  BarChart3,
  CalendarCheck,
  CalendarPlus,
  ClipboardCheck,
  Clock,
  ListChecks,
  Plus,
  Settings,
  Sun,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import DataTable from '@/components/Table/DataTable';
import { ColumnDef } from '@tanstack/react-table';
import type { LeaveRequest } from '../types';
import { displayStatus, formatDays, periodLabel, requestDays, todayStr } from '../lib/leaveEngine';
import {
  applicableLeaveTypes,
  balanceFor,
  canApprove,
  currentPeriod,
  employeeName,
  getEmployee,
  isAdmin,
  leaveTypeById,
  subordinatesOf,
  useCurrentUser,
  useLeaveState,
  actionableDays,
} from '../store/leaveStore';
import { LeaveTypeLabel, RequestStatusSummary } from '../components/LeaveStatus';
import { InfoHeading } from '@/components/ui/info-tip';
import { leaveHelp } from '@/content/fieldHelp/leave';

const BASE = '/dashboard/leave';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function LeaveDashboardPage() {
  const router = useRouter();
  const state = useLeaveState();
  const user = useCurrentUser();
  const today = todayStr();
  const period = currentPeriod(state);

  const mine = state.requests.filter(r => r.employeeId === user.id);
  const myPending = mine.filter(r => actionableDays(r, 'approve').length > 0);
  const myUpcoming = mine.filter(r => r.days.some(d => d.days > 0 && displayStatus(d, today) === 'scheduled'));
  const myTakenDays = mine
    .flatMap(r => r.days)
    .filter(d => d.days > 0 && d.date >= period.start && d.date <= period.end && displayStatus(d, today) === 'taken')
    .reduce((s, d) => s + d.days, 0);

  const team = subordinatesOf(user);
  const toApprove = state.requests.filter(r => canApprove(user, r) && actionableDays(r, 'approve').length > 0);

  // Employees on leave today (OrangeHRM dashboard widget)
  const onLeaveToday = state.requests
    .filter(r => r.days.some(d => d.date === today && d.days > 0 && d.status === 'approved'))
    .map(r => ({ r, day: r.days.find(d => d.date === today)! }));

  const balances = applicableLeaveTypes(state, user.id)
    .map(t => ({ type: t, b: balanceFor(state, user.id, t.id) }))
    .filter(x => x.b.entitled > 0 || x.b.pending + x.b.scheduled + x.b.taken > 0);

  const recent = [...mine].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const firstName = user.name.split(' ')[0];

  const recentColumns: ColumnDef<LeaveRequest>[] = [
    { id: 'type', header: 'Leave Type', cell: ({ row }) => <LeaveTypeLabel type={leaveTypeById(state, row.original.leaveTypeId)} /> },
    {
      id: 'dates',
      header: 'Dates',
      cell: ({ row }) => {
        const r = row.original;
        return r.fromDate === r.toDate
          ? format(parseISO(r.fromDate), 'EEE, dd MMM yyyy')
          : `${format(parseISO(r.fromDate), 'dd MMM')} – ${format(parseISO(r.toDate), 'dd MMM yyyy')}`;
      },
    },
    { id: 'days', header: 'Days', cell: ({ row }) => <span className="tabular-nums">{formatDays(requestDays(row.original))}</span> },
    { id: 'status', header: 'Status', cell: ({ row }) => <RequestStatusSummary request={row.original} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <Button variant="outline" size="sm" onClick={() => router.push(`${BASE}/requests/${row.original.id}`)}>
          View
        </Button>
      ),
    },
  ];

  const quickActions = [
    { label: 'Apply Leave', icon: Plus, href: `${BASE}/apply`, show: true },
    { label: 'My Leave', icon: ListChecks, href: `${BASE}/my-leave`, show: true },
    { label: 'My Entitlements', icon: Wallet, href: `${BASE}/entitlements/mine`, show: true },
    { label: 'Leave List', icon: ClipboardCheck, href: `${BASE}/list`, show: team.length > 0 },
    { label: 'Assign Leave', icon: UserPlus, href: `${BASE}/assign`, show: team.length > 0 },
    { label: 'Reports', icon: BarChart3, href: `${BASE}/reports`, show: true },
    { label: 'Configure', icon: Settings, href: `${BASE}/configure`, show: isAdmin(user) },
  ].filter(a => a.show);

  return (
    <div className="space-y-6">
      {/* Welcome banner (AHNi design) */}
      <div className="rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50 via-indigo-50 to-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="h-11 w-11 rounded-full bg-blue-100 flex items-center justify-center">
            <Sun className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome back, {firstName}!</h1>
            <p className="text-sm text-gray-600 mt-0.5">{greeting()}. Here&apos;s your leave at a glance.</p>
            <p className="text-xs text-gray-500 mt-1">
              {format(new Date(), 'EEEE, MMMM d, yyyy')} · Leave period {periodLabel(period)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => router.push(`${BASE}/apply`)}>
            <Plus className="h-4 w-4 mr-2" />
            Apply for Leave
          </Button>
          <Button variant="outline" onClick={() => router.push(`${BASE}/my-leave`)}>
            <ListChecks className="h-4 w-4 mr-2" />
            My Leave
          </Button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard tone="amber" label="Pending Requests" value={myPending.length} hint="Awaiting approval" icon={Clock} />
        <StatCard tone="blue" label="Upcoming Leave" value={myUpcoming.length} hint="Scheduled requests" icon={CalendarCheck} />
        <StatCard tone="green" label="Days Taken" value={formatDays(myTakenDays)} hint="This leave period" icon={CalendarPlus} />
        {team.length > 0 ? (
          <StatCard
            tone="violet"
            label="Awaiting Your Approval"
            value={toApprove.length}
            hint="Open Leave List"
            icon={ClipboardCheck}
            onClick={() => router.push(`${BASE}/list`)}
          />
        ) : (
          <StatCard tone="violet" label="Total Requests" value={mine.length} hint="All time" icon={ListChecks} />
        )}
      </div>

      {/* Quick actions */}
      <Card className="p-5">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {quickActions.map(a => (
            <Link
              key={a.label}
              href={a.href}
              className="flex flex-col items-center gap-2 rounded-lg border p-4 text-center text-sm text-gray-700 hover:border-blue-300 hover:bg-blue-50 transition-colors"
            >
              <a.icon className="h-5 w-5 text-blue-600" />
              {a.label}
            </Link>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          {/* Balance cards */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <InfoHeading as="h2" className="text-base font-semibold text-gray-900" info={leaveHelp.balances}>Your Leave Balances</InfoHeading>
              <Link href={`${BASE}/entitlements/mine`} className="text-sm text-blue-600 hover:underline">
                View entitlements
              </Link>
            </div>
            {balances.length === 0 ? (
              <Card className="p-6 text-sm text-gray-500 text-center">No entitlements for this leave period.</Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {balances.map(({ type, b }) => {
                  const used = b.pending + b.scheduled + b.taken;
                  const pct = b.entitled > 0 ? Math.min(100, (used / b.entitled) * 100) : 0;
                  return (
                    <Card key={type.id} className="p-4">
                      <LeaveTypeLabel type={type} className="font-medium text-gray-900" />
                      <div className="mt-3 flex items-end justify-between">
                        <div>
                          <p className={`text-3xl font-bold tabular-nums ${b.available < 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {formatDays(b.available)}
                          </p>
                          <p className="text-xs text-gray-500">Available</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-semibold tabular-nums text-gray-900">{formatDays(b.entitled)}</p>
                          <p className="text-xs text-gray-500">Entitled</p>
                        </div>
                      </div>
                      <div className="mt-3 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: type.color }} />
                      </div>
                      <p className="mt-2 text-xs text-gray-500 tabular-nums">
                        Taken {formatDays(b.taken)} · Scheduled {formatDays(b.scheduled)} · Pending {formatDays(b.pending)}
                      </p>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent requests */}
          <Card className="p-0 overflow-hidden">
            <div className="px-5 py-3 border-b flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900">Recent Leave Requests</h2>
              <Link href={`${BASE}/my-leave`} className="text-sm text-blue-600 hover:underline">
                View all
              </Link>
            </div>
            {recent.length === 0 ? (
              <div className="text-center text-sm text-gray-500 py-8">No leave requests yet.</div>
            ) : (
              <div className="px-4 pb-4">
                <DataTable
                  data={recent}
                  columns={recentColumns}
                  onRowClick={row => router.push(`${BASE}/requests/${row.original.id}`)}
                  pagination={{ total: recent.length, pageSize: 6, page: 1, onChange: () => {} }}
                />
              </div>
            )}
          </Card>
        </div>

        {/* On leave today */}
        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b flex items-center gap-2">
            <Users className="h-4 w-4 text-gray-600" />
            <InfoHeading as="h2" className="text-sm font-semibold text-gray-900" info={leaveHelp.onLeaveToday}>Employees on Leave Today</InfoHeading>
            <span className="ml-auto text-xs text-gray-500 tabular-nums">{onLeaveToday.length}</span>
          </div>
          {onLeaveToday.length === 0 ? (
            <p className="px-4 py-8 text-sm text-gray-500 text-center">No one is on leave today.</p>
          ) : (
            <ul className="divide-y">
              {onLeaveToday.map(({ r, day }) => {
                const emp = getEmployee(r.employeeId);
                return (
                  <li key={r.id} className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-900">{emp?.name ?? employeeName(r.employeeId)}</p>
                    <p className="text-xs text-gray-500">
                      {emp?.jobTitle} · {emp?.department}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-xs">
                      <LeaveTypeLabel type={leaveTypeById(state, r.leaveTypeId)} />
                      <span className="text-gray-500">{day.days < 1 ? `${formatDays(day.days)} day` : 'Full day'}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

const TONES = {
  amber: { card: 'from-amber-50 border-amber-200', icon: 'bg-amber-500', bar: 'bg-amber-400' },
  blue: { card: 'from-blue-50 border-blue-200', icon: 'bg-blue-600', bar: 'bg-blue-500' },
  green: { card: 'from-green-50 border-green-200', icon: 'bg-green-600', bar: 'bg-green-500' },
  violet: { card: 'from-violet-50 border-violet-200', icon: 'bg-violet-600', bar: 'bg-violet-500' },
} as const;

function StatCard({
  tone,
  label,
  value,
  hint,
  icon: Icon,
  onClick,
}: {
  tone: keyof typeof TONES;
  label: string;
  value: number | string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
}) {
  const t = TONES[tone];
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      onClick={onClick}
      className={`relative overflow-hidden rounded-xl border bg-gradient-to-br to-white p-4 text-left ${t.card} ${
        onClick ? 'hover:shadow-sm transition-shadow' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-700">{label}</p>
          <p className="text-3xl font-bold text-gray-900 tabular-nums mt-1">{value}</p>
          <p className="text-xs text-gray-500 mt-1">{hint}</p>
        </div>
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${t.icon}`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
      <div className={`absolute bottom-0 left-0 right-0 h-1 ${t.bar}`} />
    </Comp>
  );
}
