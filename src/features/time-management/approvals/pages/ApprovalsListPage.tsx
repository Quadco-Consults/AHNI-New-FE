/**
 * Approvals List Page
 * OrangeHRM-style timesheet approval interface for supervisors
 */

'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ColumnDef } from '@tanstack/react-table';
import { CheckCircle, XCircle, Eye, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Card from '@/components/Card';
import DataTable from '@/components/Table/DataTable';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { formatTimesheetPeriod } from '../../shared/utils/timesheetUtils';
import { apiError, useApproveTimesheets, useMe, useRejectTimesheets, useTimesheetList } from '../../shared/api/timesheets';
import type { Timesheet } from '../../shared/types';
import { toast } from 'sonner';

const PAGE_SIZE = 10;

export function ApprovalsListPage() {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [employeeFilter, setEmployeeFilter] = useState<string>('all');
  const [showBulkApproveDialog, setShowBulkApproveDialog] = useState(false);
  const [showBulkRejectDialog, setShowBulkRejectDialog] = useState(false);
  const [bulkRejectionComment, setBulkRejectionComment] = useState('');
  const { data: me } = useMe();
  // The server returns what this user may see: their team's timesheets (as approver or
  // supervisor), or everyone's for HR / admins. Never your own here.
  const { data: visible = [], isLoading } = useTimesheetList({ enabled: !!me });
  const timesheets = useMemo(
    () => visible.filter(t => t.employeeId !== me?.id && (me?.isAdmin || t.approverId === me?.id || t.status !== 'submitted')),
    [visible, me]
  );
  const approve = useApproveTimesheets();
  const reject = useRejectTimesheets();
  const employees = useMemo(() => {
    const seen = new Map<string, string>();
    timesheets.forEach(t => seen.set(t.employeeId, t.employeeName || 'Unknown'));
    return Array.from(seen, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [timesheets]);

  // Filter to show only submitted timesheets (pending approval)
  const pendingTimesheets = useMemo(() => {
    return timesheets.filter(t => {
      if (t.status !== 'submitted') return false;
      if (employeeFilter !== 'all' && t.employeeId !== employeeFilter) return false;
      return true;
    });
  }, [timesheets, employeeFilter]);

  const allSelected = pendingTimesheets.length > 0 && selectedIds.length === pendingTimesheets.length;
  const someSelected = selectedIds.length > 0 && selectedIds.length < pendingTimesheets.length;

  const handleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pendingTimesheets.map(t => t.id));
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(selectedId => selectedId !== id)
        : [...prev, id]
    );
  };

  const handleViewTimesheet = (timesheetId: string) => {
    router.push(`/dashboard/time-management/${timesheetId}`);
  };

  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [employeeFilter]);
  const pageRows = pendingTimesheets.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: ColumnDef<Timesheet>[] = [
    {
      id: 'select',
      size: 48,
      header: () => (
        <Checkbox
          checked={allSelected}
          onCheckedChange={handleSelectAll}
          className={someSelected ? 'data-[state=checked]:bg-blue-600' : ''}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={selectedIds.includes(row.original.id)}
          onCheckedChange={() => handleSelectOne(row.original.id)}
        />
      ),
    },
    {
      header: 'Employee',
      accessorKey: 'employeeName',
      cell: ({ row }) => <span className="font-medium">{row.original.employeeName}</span>,
    },
    {
      header: 'Period',
      id: 'period',
      cell: ({ row }) => formatTimesheetPeriod(row.original.startDate, row.original.endDate),
    },
    {
      header: 'Type',
      accessorKey: 'periodType',
      cell: ({ row }) => (
        <span className="text-sm text-gray-600 capitalize">{row.original.periodType}</span>
      ),
    },
    {
      header: 'Total Hours',
      id: 'totalHours',
      cell: ({ row }) => <span className="font-semibold">{row.original.totalHours.toFixed(2)}h</span>,
    },
    {
      header: 'Entries',
      id: 'entries',
      cell: ({ row }) => <span className="text-gray-600">{row.original.entries.length}</span>,
    },
    {
      header: 'Submitted',
      id: 'submittedAt',
      cell: ({ row }) => (
        <span className="text-sm text-gray-600">
          {row.original.submittedAt ? new Date(row.original.submittedAt).toLocaleDateString() : '-'}
        </span>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      header: 'Actions',
      id: 'actions',
      cell: ({ row }) => (
        <Button variant="ghost" size="sm" onClick={() => handleViewTimesheet(row.original.id)}>
          <Eye className="h-4 w-4 mr-1" />
          Review
        </Button>
      ),
    },
  ];

  const handleBulkApprove = () => {
    if (selectedIds.length === 0) {
      toast.error('Please select at least one timesheet');
      return;
    }
    setShowBulkApproveDialog(true);
  };

  const confirmBulkApprove = async () => {
    try {
      const r = await approve.mutateAsync(selectedIds);
      if (r.ok) toast.success(`${r.ok} timesheet(s) approved`);
      if (r.failed.length) toast.error(`${r.failed.length} not approved: ${r.failed[0]}`);
    } catch (e) {
      toast.error(apiError(e, 'Approval failed.'));
    }
    setSelectedIds([]);
    setShowBulkApproveDialog(false);
  };

  const handleBulkReject = () => {
    if (selectedIds.length === 0) {
      toast.error('Please select at least one timesheet');
      return;
    }
    setShowBulkRejectDialog(true);
  };

  const confirmBulkReject = async () => {
    if (!bulkRejectionComment.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    const r = await reject.mutateAsync({ ids: selectedIds, reason: bulkRejectionComment.trim() });
    if (r.ok) toast.success(`${r.ok} timesheet(s) rejected`);
    if (r.failed.length) toast.error(`${r.failed.length} not rejected: ${r.failed[0]}`);
    setSelectedIds([]);
    setBulkRejectionComment('');
    setShowBulkRejectDialog(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Timesheet Approvals</h1>
        <p className="text-sm text-gray-600 mt-1">
          Review and approve team member timesheets
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide">Pending Approval</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">
            {timesheets.filter(t => t.status === 'submitted').length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide">Approved</p>
          <p className="text-2xl font-bold text-green-600 mt-1">
            {timesheets.filter(t => t.status === 'approved').length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide">Rejected</p>
          <p className="text-2xl font-bold text-red-600 mt-1">
            {timesheets.filter(t => t.status === 'rejected').length}
          </p>
        </Card>
      </div>

      {/* Filters and Actions */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Filter className="h-4 w-4 text-gray-500" />
            <Select value={employeeFilter} onValueChange={(v) => { setEmployeeFilter(v); setSelectedIds([]); }}>
              <SelectTrigger className="w-[250px]">
                <SelectValue placeholder="Filter by employee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Employees</SelectItem>
                {employees.map(emp => (
                  <SelectItem key={emp.id} value={emp.id}>
                    {emp.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">
                {selectedIds.length} selected
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkReject}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject
              </Button>
              <Button
                size="sm"
                onClick={handleBulkApprove}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Approve
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Timesheets Table */}
      <Card className="p-4">
        {!isLoading && pendingTimesheets.length === 0 ? (
          <p className="text-center py-8 text-gray-500">No pending timesheets for approval</p>
        ) : (
          <DataTable
            data={pageRows}
            columns={columns}
            isLoading={isLoading}
            pagination={{ total: pendingTimesheets.length, pageSize: PAGE_SIZE, page, onChange: (p: number) => setPage(p) }}
          />
        )}
      </Card>

      {/* Bulk Approve Confirmation */}
      <ConfirmationDialog
        open={showBulkApproveDialog}
        title="Approve Selected Timesheets?"
        description={`Are you sure you want to approve ${selectedIds.length} timesheet(s)? This action cannot be undone.`}
        loading={approve.isPending}
        onCancel={() => setShowBulkApproveDialog(false)}
        onOk={confirmBulkApprove}
      />

      {/* Bulk Reject Dialog (collects a reason) */}
      <Dialog
        open={showBulkRejectDialog}
        onOpenChange={(o) => {
          setShowBulkRejectDialog(o);
          if (!o) setBulkRejectionComment('');
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Selected Timesheets</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting {selectedIds.length} timesheet(s). This will be sent to all affected employees.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Enter rejection reason..."
              value={bulkRejectionComment}
              onChange={(e) => setBulkRejectionComment(e.target.value)}
              rows={4}
              className="w-full"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={reject.isPending}
              onClick={() => {
                setShowBulkRejectDialog(false);
                setBulkRejectionComment('');
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmBulkReject}
              disabled={reject.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Reject {selectedIds.length} Timesheet(s)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
