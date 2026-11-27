'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ColumnDef } from '@tanstack/react-table';
import { Play } from 'lucide-react';
import { toast } from 'sonner';

import Card from '@/components/Card';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import DataTable from '@/components/Table/DataTable';
import AddSquareIcon from '@/components/icons/AddSquareIcon';
import DeleteIcon from '@/components/icons/DeleteIcon';
import EditIcon from '@/components/icons/EditIcon';
import EyeIcon from '@/components/icons/EyeIcon';
import MoreOptionsHorizontalIcon from '@/components/icons/MoreOptionsHorizontalIcon';
import SearchIcon from '@/components/icons/SearchIcon';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import useDebounce from '@/utils/useDebounce';
import {
  TYPE_LABEL,
  fmtDate,
  fmtRating,
  perfError,
  periodLabel,
  useAppraisalAction,
  useAppraisals,
  usePerformanceSummary,
  type Appraisal,
} from '../api';
import { AppraisalFormDialog, PageHeader, PartBadge, PerformanceNav, StatusBadge } from '../components';

const PAGE_SIZE = 10;
const STATUSES = [
  { id: 'all', label: 'All statuses' },
  { id: 'inactive', label: 'Inactive' },
  { id: 'activated', label: 'Activated' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
];
const TYPES = [{ id: 'all', label: 'All kinds' }, ...Object.entries(TYPE_LABEL).map(([id, label]) => ({ id, label }))];

type Mode = 'mine' | 'evaluate' | 'all';
const COPY: Record<Mode, { title: string; subtitle: string; empty: string }> = {
  mine: {
    title: 'My Appraisals',
    subtitle: 'Your probation and 360 appraisals. Complete your self evaluation where it is open.',
    empty: 'You have no active appraisals.',
  },
  evaluate: {
    title: 'Evaluations To Do',
    subtitle: 'Appraisals where you are the supervisor (main evaluator) or a peer.',
    empty: 'Nothing to evaluate.',
  },
  all: {
    title: 'All Appraisals',
    subtitle: 'Start an appraisal, activate it, and follow it to completion.',
    empty: 'No appraisals match.',
  },
};

export default function ReviewListPage({ mode }: { mode: Mode }) {
  const router = useRouter();
  const { data: summary } = usePerformanceSummary();
  const isHr = !!summary?.is_hr;

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search, 400);
  useEffect(() => setPage(1), [debounced, status, type]);

  const { data, isLoading } = useAppraisals({ scope: mode, status, appraisal_type: type, search: debounced, page, size: PAGE_SIZE });
  const rows = data?.results ?? [];

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Appraisal | null>(null);
  const [confirm, setConfirm] = useState<{ a: Appraisal; action: 'activate' | 'delete' } | null>(null);
  const act = useAppraisalAction();

  const open = (a: Appraisal) => router.push(`/dashboard/performance/reviews/${a.id}`);
  const runConfirm = async () => {
    if (!confirm) return;
    try {
      await act.mutateAsync({ id: confirm.a.id, action: confirm.action });
      toast.success(confirm.action === 'delete' ? 'Appraisal deleted' : 'Appraisal activated');
    } catch (e) {
      toast.error(perfError(e));
    } finally {
      setConfirm(null);
    }
  };

  const columns: ColumnDef<Appraisal>[] = [
    ...(mode !== 'mine'
      ? [
          {
            header: 'Employee',
            id: 'employee',
            cell: ({ row }: any) => (
              <div className="min-w-0">
                <p className="font-medium text-gray-900 truncate">{row.original.employee.name}</p>
                <p className="text-xs text-gray-500 truncate">{row.original.job_title || '—'}</p>
              </div>
            ),
          } as ColumnDef<Appraisal>,
        ]
      : []),
    {
      header: 'Appraisal',
      id: 'cycle',
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="font-medium text-gray-900 truncate">{row.original.cycle_name}</p>
          <p className="text-xs text-gray-500">{TYPE_LABEL[row.original.appraisal_type]}</p>
        </div>
      ),
    },
    { header: 'Period', id: 'period', cell: ({ row }) => <span className="whitespace-nowrap">{periodLabel(row.original)}</span> },
    { header: 'Due', id: 'due', cell: ({ row }) => <span className="whitespace-nowrap">{fmtDate(row.original.due_date)}</span> },
    {
      header: 'Evaluators',
      id: 'evaluators',
      cell: ({ row }) => {
        const evs = row.original.evaluators;
        const done = evs.filter(e => e.status === 'completed').length;
        return <span className="whitespace-nowrap">{done} of {evs.length} done</span>;
      },
    },
    ...(mode !== 'all'
      ? [
          {
            header: mode === 'mine' ? 'My Self Evaluation' : 'My Evaluation',
            id: 'mine',
            cell: ({ row }: any) => {
              const me = row.original.evaluators.find((e: any) => e.is_me);
              return me ? <PartBadge status={me.status} label={me.status_label} /> : '—';
            },
          } as ColumnDef<Appraisal>,
        ]
      : []),
    { header: 'Status', id: 'status', cell: ({ row }) => <StatusBadge status={row.original.status} label={row.original.status_label} /> },
    { header: 'Final Rating', id: 'final', cell: ({ row }) => fmtRating(row.original.final_rating) },
    {
      header: 'Action',
      id: 'actions',
      size: 50,
      cell: ({ row }) => {
        const a = row.original;
        return (
          <div onClick={e => e.stopPropagation()}>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" className="flex gap-2 py-6" aria-label="Appraisal actions">
                  <MoreOptionsHorizontalIcon />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-fit">
                <Button className="w-full flex items-center justify-start gap-2" variant="ghost" onClick={() => open(a)}>
                  <EyeIcon />
                  {a.can.evaluate ? 'Evaluate' : 'View'}
                </Button>
                {a.can.edit && (
                  <Button
                    className="w-full flex items-center justify-start gap-2"
                    variant="ghost"
                    onClick={() => {
                      setEditing(a);
                      setFormOpen(true);
                    }}
                  >
                    <EditIcon /> Edit
                  </Button>
                )}
                {a.can.activate && (
                  <Button className="w-full flex items-center justify-start gap-2" variant="ghost" onClick={() => setConfirm({ a, action: 'activate' })}>
                    <Play className="h-4 w-4" /> Activate
                  </Button>
                )}
                {a.can.delete && (
                  <Button
                    className="w-full flex items-center justify-start gap-2 text-red-600"
                    variant="ghost"
                    onClick={() => setConfirm({ a, action: 'delete' })}
                  >
                    <DeleteIcon /> Delete
                  </Button>
                )}
              </PopoverContent>
            </Popover>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PerformanceNav />
      <PageHeader title={COPY[mode].title} subtitle={COPY[mode].subtitle}>
        {mode === 'all' && isHr && (
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <AddSquareIcon /> Start Appraisal
          </Button>
        )}
      </PageHeader>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {mode !== 'mine' && (
            <span className="flex items-center w-full sm:w-1/3 px-2 py-2 border rounded-lg">
              <SearchIcon />
              <input
                className="ml-2 h-6 border-none bg-none focus:outline-none outline-none w-full"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by employee, appraisal or job title…"
                aria-label="Search appraisals"
              />
            </span>
          )}
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-[200px]" aria-label="Filter by kind">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TYPES.map(t => (
                <SelectItem key={t.id} value={t.id}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[170px]" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.filter(s => mode === 'all' || s.id !== 'inactive').map(s => (
                <SelectItem key={s.id} value={s.id}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="ml-auto text-sm text-gray-500">{data?.count ?? 0} appraisal(s)</span>
        </div>
        <DataTable
          data={rows}
          columns={columns}
          isLoading={isLoading}
          onRowClick={row => open(row.original)}
          pagination={{ total: data?.count ?? 0, pageSize: PAGE_SIZE, page, onChange: setPage }}
        />
      </Card>

      <AppraisalFormDialog open={formOpen} onOpenChange={setFormOpen} appraisal={editing} />
      <ConfirmationDialog
        open={!!confirm}
        title={confirm?.action === 'delete' ? 'Delete this appraisal?' : 'Activate this appraisal?'}
        description={
          confirm?.action === 'delete'
            ? `The inactive appraisal for ${confirm?.a.employee.name} will be removed.`
            : `${confirm?.a.evaluators.length} evaluator(s) will be able to start. It can't be edited after this.`
        }
        loading={act.isPending}
        onCancel={() => setConfirm(null)}
        onOk={runConfirm}
      />
    </div>
  );
}
