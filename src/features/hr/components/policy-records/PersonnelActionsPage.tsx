'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { HrRoutes } from '@/constants/RouterConstants';
import { usePersonnelActions, useMe } from './api';
import { EmptyRow, ErrorBox, PageHeader, RecordStatus, StatusTabs, fmtDate } from './shared';

const STATUS_FILTERS: [string, string][] = [
  ['pending', 'Pending approval'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
  ['', 'All'],
];

export default function PersonnelActionsPage() {
  const [status, setStatus] = useState('pending');
  const [search, setSearch] = useState('');
  const me = useMe();
  const { data = [], isLoading, error } = usePersonnelActions(status ? { status } : {});

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter(r =>
      [r.par_number, r.employee_name, r.employee_detail?.name, r.action_type_display, r.summary]
        .filter(Boolean)
        .some(v => String(v).toLowerCase().includes(q))
    );
  }, [data, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<FileText className="h-6 w-6 text-blue-600" />}
        title="Personnel Action Reports"
        description={
          <>
            A Personnel Action Report (PAR) is written automatically whenever an employee&apos;s compensation, acting
            allowance, position or probation status changes. HR or the Managing Director approves it before payroll uses
            the change; the person who made the change can&apos;t approve it (Manual 5.3.2).
            {me.data && !me.data.isHr && !me.data.isMd && ' You can see your own reports here.'}
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusTabs value={status} onChange={setStatus} options={STATUS_FILTERS} />
        <Input
          className="w-full sm:w-72"
          placeholder="Search by PAR number, employee or action"
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label="Search reports"
        />
      </div>

      <ErrorBox message={error ? 'The reports could not be loaded. Refresh the page to try again.' : undefined} />

      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <EmptyRow>Loading reports...</EmptyRow>
        ) : rows.length === 0 ? (
          <EmptyRow>
            {status === 'pending' ? 'No reports are waiting for approval.' : 'No reports match.'}
          </EmptyRow>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>PAR</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Effective</TableHead>
                  <TableHead>Changed by</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">
                      <Link className="text-blue-700 hover:underline" href={HrRoutes.PERSONNEL_ACTION_DETAIL.replace(':id', r.id)}>
                        {r.par_number || 'View'}
                      </Link>
                    </TableCell>
                    <TableCell>{r.employee_detail?.name || r.employee_name || '—'}</TableCell>
                    <TableCell>
                      <div>{r.action_type_display}</div>
                      {r.summary && <div className="text-xs text-gray-500 line-clamp-1 max-w-md">{r.summary}</div>}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(r.effective_date)}</TableCell>
                    <TableCell>
                      <div>{r.created_by_detail?.name || '—'}</div>
                      <div className="text-xs text-gray-500">{fmtDate(r.created_datetime)}</div>
                    </TableCell>
                    <TableCell>
                      <RecordStatus status={r.approval_status} label={r.approval_status_display} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
