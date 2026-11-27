/**
 * Timesheets List Page
 * OrangeHRM-style timesheet listing with filters and search
 */

'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ColumnDef } from '@tanstack/react-table';
import { Plus, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Card from '@/components/Card';
import DataTable from '@/components/Table/DataTable';
import SearchIcon from '@/components/icons/SearchIcon';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { formatTimesheetPeriod } from '../../shared/utils/timesheetUtils';
import { useMe, useTimesheetList } from '../../shared/api/timesheets';
import type { Timesheet, TimesheetStatus } from '../../shared/types';

const PAGE_SIZE = 10;

export function TimesheetsListPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TimesheetStatus | 'all'>('all');
  // The signed-in staff member's own timesheets (from the server)
  const { data: me } = useMe();
  const { data: timesheets = [], isLoading, isError, refetch } = useTimesheetList({
    employee: me?.id,
    enabled: !!me?.id,
  });


  // Filter and search timesheets
  const filteredTimesheets = useMemo(() => {
    return [...timesheets]
      .sort((a, b) => b.startDate.localeCompare(a.startDate) || (a.employeeName || '').localeCompare(b.employeeName || ''))
      .filter(timesheet => {
      // Status filter
      if (statusFilter !== 'all' && timesheet.status !== statusFilter) {
        return false;
      }

      // Search filter (employee name or period)
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const employeeName = timesheet.employeeName?.toLowerCase() || '';
        const period = formatTimesheetPeriod(timesheet.startDate, timesheet.endDate).toLowerCase();

        return employeeName.includes(query) || period.includes(query);
      }

      return true;
    });
  }, [timesheets, searchQuery, statusFilter]);

  // Status counts
  const statusCounts = useMemo(() => {
    return {
      all: timesheets.length,
      draft: timesheets.filter(t => t.status === 'draft').length,
      submitted: timesheets.filter(t => t.status === 'submitted').length,
      approved: timesheets.filter(t => t.status === 'approved').length,
      rejected: timesheets.filter(t => t.status === 'rejected').length,
    };
  }, [timesheets]);

  const handleViewTimesheet = (timesheetId: string) => {
    router.push(`/dashboard/time-management/${timesheetId}`);
  };

  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [searchQuery, statusFilter]);
  const pageRows = filteredTimesheets.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: ColumnDef<Timesheet>[] = [
    {
      header: 'Period',
      id: 'period',
      cell: ({ row }) => (
        <span className="font-medium">
          {formatTimesheetPeriod(row.original.startDate, row.original.endDate)}
        </span>
      ),
    },
    { header: 'Employee', accessorKey: 'employeeName' },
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
      header: 'Status',
      accessorKey: 'status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      header: 'Actions',
      id: 'actions',
      size: 100,
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            handleViewTimesheet(row.original.id);
          }}
        >
          <Eye className="h-4 w-4 mr-1" />
          View
        </Button>
      ),
    },
  ];

  // Same as the old timesheet: open the entry table for the current week.
  // The create page redirects to the existing timesheet if this week already has one.
  const handleCreateTimesheet = () => {
    router.push('/dashboard/time-management/create');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Timesheets</h1>
          <p className="text-sm text-gray-600 mt-1">
            View and manage your timesheet entries
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleCreateTimesheet}>
            <Plus className="h-4 w-4 mr-2" />
            Create Timesheet
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide">All</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{statusCounts.all}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide">Draft</p>
          <p className="text-2xl font-bold text-gray-600 mt-1">{statusCounts.draft}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide">Submitted</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{statusCounts.submitted}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide">Approved</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{statusCounts.approved}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide">Rejected</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{statusCounts.rejected}</p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <span className="flex flex-1 items-center px-2 py-2 border rounded-lg">
            <SearchIcon />
            <input
              className="ml-2 h-6 border-none bg-none focus:outline-none outline-none w-[100%]"
              placeholder="Search by employee or period..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              type="text"
            />
          </span>

          {/* Status Filter */}
          <Select
            value={statusFilter}
            onValueChange={(value) => setStatusFilter(value as TimesheetStatus | 'all')}
          >
            <SelectTrigger className="w-full md:w-[200px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Timesheets Table */}
      <Card className="p-4">
        {isError ? (
          <div className="text-center py-8">
            <p className="text-red-500">Your timesheets couldn&apos;t be loaded.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : !(isLoading || !me) && filteredTimesheets.length === 0 ? (
          <p className="text-center py-8 text-gray-500">
            {timesheets.length ? 'No timesheets match' : 'No timesheets yet. Click “Create Timesheet” to log this week.'}
          </p>
        ) : (
          <DataTable
            data={pageRows}
            columns={columns}
            isLoading={isLoading || !me}
            onRowClick={(row) => handleViewTimesheet(row.original.id)}
            pagination={{ total: filteredTimesheets.length, pageSize: PAGE_SIZE, page, onChange: (p: number) => setPage(p) }}
          />
        )}
      </Card>

      {/* Results Summary */}
      {filteredTimesheets.length > 0 && (
        <div className="text-sm text-gray-600 text-center">
          Showing {filteredTimesheets.length} of {timesheets.length} timesheets
        </div>
      )}

    </div>
  );
}
