/**
 * Leave Entitlements and Usage Report
 * OrangeHRM "Leave → Reports → Leave Entitlements and Usage Report".
 *
 * Generate for a Leave Type (rows = employees) or an Employee (rows = leave types).
 * Scope: HR admin = everyone; supervisor = self + direct reports; employee = self only.
 * The report is live; Export CSV / Download PDF / Print act on the table currently shown.
 */

'use client';

import { useMemo, useState } from 'react';
import { BarChart3, Download, FileText, Printer } from 'lucide-react';
import { format } from 'date-fns';
import { AhniPdf, fileSafe } from '@/utils/ahniPdf';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import DataTable from '@/components/Table/DataTable';
import { ColumnDef } from '@tanstack/react-table';
import { usePaged } from '../lib/usePaged';
import { LeaveTypeLabel } from '../components/LeaveStatus';
import { formatDays, getPeriodOptions, periodLabel } from '../lib/leaveEngine';
import {
  currentPeriod,
  employees,
  isAdmin,
  subordinatesOf,
  useCurrentUser,
  useLeaveReady,
  useLeaveState, balanceFor } from '../store/leaveStore';
import type { LeaveBalance, LeaveEmployee } from '../types';
import { FieldLabel } from '@/components/ui/info-tip';
import { leaveHelp } from '@/content/fieldHelp/leave';

type GenerateFor = 'type' | 'employee';
const ALL = 'all';
const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b));

interface ReportRow {
  key: string;
  label: React.ReactNode;
  csvLabel: string[];
  balance: LeaveBalance;
}

/** Sum balances for the totals row. */
function sumBalances(rows: ReportRow[]): LeaveBalance {
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const t = rows.reduce(
    (acc, r) => ({
      entitled: acc.entitled + r.balance.entitled,
      pending: acc.pending + r.balance.pending,
      scheduled: acc.scheduled + r.balance.scheduled,
      taken: acc.taken + r.balance.taken,
      available: acc.available + r.balance.available,
    }),
    { entitled: 0, pending: 0, scheduled: 0, taken: 0, available: 0 }
  );
  return { entitled: r2(t.entitled), pending: r2(t.pending), scheduled: r2(t.scheduled), taken: r2(t.taken), available: r2(t.available) };
}

/** Download rows as a CSV file. */
function downloadCsv(filename: string, rows: string[][]) {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const csv = rows.map(r => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function LeaveReportsPage() {
  const ready = useLeaveReady();
  const state = useLeaveState();
  const user = useCurrentUser();

  const admin = isAdmin(user);
  const canChoose = admin || user.role === 'supervisor';

  /** Employees this user may report on. */
  const scope: LeaveEmployee[] = useMemo(() => {
    if (admin) return employees;
    if (user.role === 'supervisor') return [user, ...subordinatesOf(user)];
    return [user];
  }, [admin, user]);

  const periods = useMemo(() => getPeriodOptions(state.periodConfig), [state.periodConfig]);
  const currentStart = currentPeriod(state).start;

  const [generateFor, setGenerateFor] = useState<GenerateFor>('type');
  const [leaveTypeId, setLeaveTypeId] = useState<string>(
    () => state.leaveTypes.find(t => t.isActive)?.id ?? state.leaveTypes[0]?.id ?? ''
  );
  const [periodStart, setPeriodStart] = useState(currentStart);
  const [department, setDepartment] = useState(ALL);
  const [location, setLocation] = useState(ALL);
  const [employeeId, setEmployeeId] = useState<string>('');

  const period = periods.find(p => p.start === periodStart) ?? periods[1];
  const mode: GenerateFor = canChoose ? generateFor : 'employee';
  // Fall back to self when the selection is outside the current user's scope (e.g. after switching demo user).
  const effectiveEmployeeId = scope.some(e => e.id === employeeId) ? employeeId : user.id;
  const effectiveTypeId = state.leaveTypes.some(t => t.id === leaveTypeId) ? leaveTypeId : state.leaveTypes[0]?.id ?? '';
  const leaveType = state.leaveTypes.find(t => t.id === effectiveTypeId);
  const reportEmployee = scope.find(e => e.id === effectiveEmployeeId) ?? user;

  const departments = useMemo(() => uniq(scope.map(e => e.department).filter(Boolean)), [scope]);
  const locations = useMemo(() => uniq(scope.map(e => e.location).filter(Boolean)), [scope]);

  const rows: ReportRow[] = useMemo(() => {
    if (mode === 'type') {
      if (!effectiveTypeId) return [];
      return scope
        .filter(e => (department === ALL || e.department === department) && (location === ALL || e.location === location))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(e => ({
          key: e.id,
          label: (
            <div>
              <div className="font-medium text-gray-900">{e.name}</div>
              <div className="text-xs text-gray-500">{e.employeeNo} · {e.location}</div>
            </div>
          ),
          csvLabel: [e.name, e.employeeNo, e.department, e.location],
          balance: balanceFor(state, e.id, effectiveTypeId, period),
        }));
    }
    return state.leaveTypes
      .map(t => {
        const hasEntitlement = state.entitlements.some(
          en => en.employeeId === effectiveEmployeeId && en.leaveTypeId === t.id && en.periodStart === period.start
        );
        const balance = balanceFor(state, effectiveEmployeeId, t.id, period);
        const hasLeave = balance.pending + balance.scheduled + balance.taken > 0;
        return { t, balance, show: hasEntitlement || hasLeave };
      })
      .filter(x => x.show)
      .sort((a, b) => a.t.name.localeCompare(b.t.name))
      .map(({ t, balance }) => ({
        key: t.id,
        label: <LeaveTypeLabel type={t} className="font-medium text-gray-900" />,
        csvLabel: [t.name],
        balance,
      }));
  }, [mode, scope, department, location, effectiveTypeId, effectiveEmployeeId, period, state]);

  const totals = useMemo(() => sumBalances(rows), [rows]);
  const { pageRows, pagination } = usePaged(rows);

  if (!ready) return null;

  const title = canChoose ? 'Leave Entitlements and Usage Report' : 'My Leave Entitlements and Usage';
  const subtitle =
    mode === 'type'
      ? `${leaveType?.name ?? '—'} · ${periodLabel(period)}${department !== ALL ? ` · ${department}` : ''}${location !== ALL ? ` · ${location}` : ''}`
      : `${reportEmployee.name} · ${periodLabel(period)}`;

  const exportCsv = () => {
    const year = period.start.slice(0, 4);
    const header =
      mode === 'type'
        ? ['Employee', 'Employee No', 'Department', 'Location']
        : ['Leave Type'];
    const nums = (b: LeaveBalance) => [b.entitled, b.pending, b.scheduled, b.taken, b.available].map(formatDays);
    const data: string[][] = [
      [...header, 'Entitlements (Days)', 'Pending Approval (Days)', 'Scheduled (Days)', 'Taken (Days)', 'Balance (Days)'],
      ...rows.map(r => [...r.csvLabel, ...nums(r.balance)]),
      [...['Total'], ...Array(header.length - 1).fill(''), ...nums(totals)],
    ];
    const filename =
      mode === 'type'
        ? `leave-usage-by-type-${slug(leaveType?.name ?? 'type')}-${year}.csv`
        : `leave-usage-by-employee-${slug(reportEmployee.name)}-${year}.csv`;
    downloadCsv(filename, data);
    toast.success(`Exported ${rows.length} row(s) to ${filename}`);
  };

  const exportPdf = async () => {
    try {
      const nums = (b: LeaveBalance) => [b.entitled, b.pending, b.scheduled, b.taken, b.available].map(formatDays);
      const numHead = ['Entitlements (Days)', 'Pending Approval (Days)', 'Scheduled (Days)', 'Taken (Days)', 'Balance (Days)'];
      const labelHead = mode === 'type' ? ['Employee', 'Employee No', 'Department', 'Location'] : ['Leave Type'];
      const right = { halign: 'right' };
      const numStyles = Object.fromEntries(numHead.map((_, i) => [labelHead.length + i, right]));
      const bold = (v: string) => ({ content: v, styles: { fontStyle: 'bold' } });

      const pdf = await AhniPdf.create({
        title,
        ref: `LR/${format(new Date(), 'yyyyMMdd')}`,
        orientation: mode === 'type' ? 'landscape' : 'portrait',
      });
      pdf.details(
        mode === 'type'
          ? [
              ['Generated for', 'Leave Type'],
              ['Leave type', leaveType?.name],
              ['Leave period', periodLabel(period)],
              ['Department', department === ALL ? 'All' : department],
              ['Location', location === ALL ? 'All' : location],
              ['Records', rows.length],
            ]
          : [
              ['Generated for', 'Employee'],
              ['Employee', reportEmployee.name],
              ['Leave period', periodLabel(period)],
              ['Records', rows.length],
            ]
      );
      pdf.table(
        [...labelHead, ...numHead],
        rows.length
          ? [
              ...rows.map(r => [...r.csvLabel, ...nums(r.balance)]),
              [
                { content: 'Total', colSpan: labelHead.length, styles: { fontStyle: 'bold' } },
                ...nums(totals).map(bold),
              ],
            ]
          : [[{ content: 'No records found for the selected criteria.', colSpan: labelHead.length + 5 }]],
        numStyles,
        8.5
      );
      const who = mode === 'type' ? leaveType?.name ?? 'type' : reportEmployee.name;
      pdf.save(`Leave_Usage_${fileSafe(who)}_${period.start.slice(0, 4)}.pdf`);
    } catch {
      toast.error('Could not create the PDF');
    }
  };

  const firstColLabel = mode === 'type' ? 'Employee' : 'Leave Type';

  const num = (v: number, strong = false) => (
    <span className={`tabular-nums ${strong ? 'font-medium' : ''} ${v < 0 ? 'text-red-600' : ''}`}>{formatDays(v)}</span>
  );
  const columns: ColumnDef<ReportRow>[] = [
    { id: 'label', header: firstColLabel, cell: ({ row }) => row.original.label, footer: () => 'Total' },
    ...(mode === 'type'
      ? [{ id: 'department', header: 'Department', cell: ({ row }) => row.original.csvLabel[2] } as ColumnDef<ReportRow>]
      : []),
    { id: 'entitled', header: 'Entitlements (Days)', cell: ({ row }) => num(row.original.balance.entitled), footer: () => num(totals.entitled) },
    { id: 'pending', header: 'Pending Approval (Days)', cell: ({ row }) => num(row.original.balance.pending), footer: () => num(totals.pending) },
    { id: 'scheduled', header: 'Scheduled (Days)', cell: ({ row }) => num(row.original.balance.scheduled), footer: () => num(totals.scheduled) },
    { id: 'taken', header: 'Taken (Days)', cell: ({ row }) => num(row.original.balance.taken), footer: () => num(totals.taken) },
    {
      id: 'available',
      header: 'Balance (Days)',
      cell: ({ row }) => num(row.original.balance.available, true),
      footer: () => num(totals.available, true),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          </div>
          <p className="text-sm text-gray-600">
            Entitlements, pending, scheduled and taken leave with the remaining balance.
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" onClick={exportCsv} disabled={rows.length === 0}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Button variant="outline" onClick={exportPdf}>
            <FileText className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
        </div>
      </div>

      {/* Criteria */}
      <Card className="p-4 space-y-4 print:hidden">
        {canChoose && (
          <div className="flex flex-wrap items-center gap-3">
            <FieldLabel className="text-sm" info={leaveHelp.generateFor}>Generate For</FieldLabel>
            <Tabs value={generateFor} onValueChange={v => setGenerateFor(v as GenerateFor)}>
              <TabsList>
                <TabsTrigger value="type">Leave Type</TabsTrigger>
                <TabsTrigger value="employee">Employee</TabsTrigger>
              </TabsList>
            </Tabs>
            {!admin && (
              <span className="text-xs text-gray-500">Showing you and your {scope.length - 1} direct report(s)</span>
            )}
          </div>
        )}

        {mode === 'type' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label>Leave Type</Label>
              <Select value={effectiveTypeId} onValueChange={setLeaveTypeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select leave type" />
                </SelectTrigger>
                <SelectContent>
                  {state.leaveTypes.map(t => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                      {!t.isActive && ' (inactive)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <PeriodSelect periods={periods} value={period.start} currentStart={currentStart} onChange={setPeriodStart} />
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All</SelectItem>
                  {departments.map(d => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Location</Label>
              <Select value={location} onValueChange={setLocation}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All</SelectItem>
                  {locations.map(l => (
                    <SelectItem key={l} value={l}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label>Employee</Label>
              <Select value={effectiveEmployeeId} onValueChange={setEmployeeId} disabled={!canChoose}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {scope.map(e => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.name}
                      {e.id === user.id && ' (me)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <PeriodSelect periods={periods} value={period.start} currentStart={currentStart} onChange={setPeriodStart} />
          </div>
        )}
      </Card>

      {/* Report */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm text-gray-700">{subtitle}</div>
          <div className="text-xs text-gray-500">
            {rows.length} record{rows.length === 1 ? '' : 's'} found
          </div>
        </div>
        {rows.length === 0 ? (
          <div className="text-center text-sm text-gray-500 py-10">No records found for the selected criteria.</div>
        ) : (
          <>
            {/* On screen: paged */}
            <div className="px-4 pb-4 print:hidden">
              <DataTable data={pageRows} columns={columns} pagination={pagination} footer />
            </div>
            {/* Print: every row on one page; the pager is hidden */}
            <div className="hidden print:block px-4 pb-4 [&_ul]:hidden">
              <DataTable
                data={rows}
                columns={columns}
                pagination={{ total: rows.length, pageSize: Math.max(rows.length, 1), page: 1, onChange: () => {} }}
                footer
              />
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

function PeriodSelect({
  periods,
  value,
  currentStart,
  onChange,
}: {
  periods: { start: string; end: string }[];
  value: string;
  currentStart: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label>Leave Period</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger>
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
  );
}
