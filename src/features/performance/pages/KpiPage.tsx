'use client';

import { useEffect, useMemo, useState } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';

import Card from '@/components/Card';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import DataTable from '@/components/Table/DataTable';
import AddSquareIcon from '@/components/icons/AddSquareIcon';
import DeleteIcon from '@/components/icons/DeleteIcon';
import EditIcon from '@/components/icons/EditIcon';
import MoreOptionsHorizontalIcon from '@/components/icons/MoreOptionsHorizontalIcon';
import SearchIcon from '@/components/icons/SearchIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { perfError, usePerformanceSummary, usePositions, useDeleteKpi, useKpis, useSaveKpi, type Kpi } from '../api';
import { PageHeader, PerformanceNav } from '../components';

const PAGE_SIZE = 10;
const ALL = '__all';

function KpiDialog({ open, onOpenChange, kpi }: { open: boolean; onOpenChange: (o: boolean) => void; kpi: Kpi | null }) {
  const { data: positions = [] } = usePositions();
  const save = useSaveKpi();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [position, setPosition] = useState(ALL);
  const [min, setMin] = useState('1');
  const [max, setMax] = useState('5');
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    setTitle(kpi?.title ?? '');
    setDescription(kpi?.description ?? '');
    setPosition(kpi?.position ?? ALL);
    setMin(String(kpi?.min_rating ?? 1));
    setMax(String(kpi?.max_rating ?? 5));
    setActive(kpi?.is_active ?? true);
  }, [open, kpi]);

  const submit = async () => {
    if (!title.trim()) return toast.error('Enter the KPI.');
    if (Number(max) <= Number(min)) return toast.error('Maximum rating must be higher than the minimum.');
    try {
      await save.mutateAsync({
        id: kpi?.id,
        title: title.trim(),
        description,
        position: position === ALL ? null : position,
        min_rating: Number(min),
        max_rating: Number(max),
        is_active: active,
      });
      toast.success('KPI saved');
      onOpenChange(false);
    } catch (e) {
      toast.error(perfError(e, 'Could not save the KPI'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{kpi ? 'Edit KPI' : 'Add KPI'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Key performance indicator *</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Timely submission of monthly reports" />
          </div>
          <div className="space-y-1.5">
            <Label>Job title</Label>
            <Select value={position} onValueChange={setPosition}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value={ALL}>All job titles</SelectItem>
                {positions.map(p => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Minimum rating</Label>
              <Input type="number" min={0} value={min} onChange={e => setMin(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Maximum rating</Label>
              <Input type="number" min={1} value={max} onChange={e => setMax(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="How it is measured (optional)" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={active} onCheckedChange={setActive} /> Active (used in new reviews)
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function KpiPage() {
  const { data: summary } = usePerformanceSummary();
  const isHr = !!summary?.is_hr;
  const { data: positions = [] } = usePositions();
  const [job, setJob] = useState(ALL);
  const [search, setSearch] = useState('');
  const { data: kpis = [], isLoading } = useKpis(job === ALL ? {} : { position: job });
  const del = useDeleteKpi();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Kpi | null>(null);
  const [deleting, setDeleting] = useState<Kpi | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? kpis.filter(k => `${k.title} ${k.position_name ?? ''}`.toLowerCase().includes(q)) : kpis;
  }, [kpis, search]);
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [search, job]);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: ColumnDef<Kpi>[] = [
    { header: 'Key Performance Indicator', accessorKey: 'title', cell: ({ row }) => <span className="font-medium">{row.original.title}</span> },
    { header: 'Job Title', id: 'job', cell: ({ row }) => row.original.position_name || <span className="text-gray-500">All job titles</span> },
    { header: 'Min Rating', accessorKey: 'min_rating' },
    { header: 'Max Rating', accessorKey: 'max_rating' },
    {
      header: 'Status',
      id: 'active',
      cell: ({ row }) => (
        <Badge
          variant="default"
          className={cn(
            'p-1 rounded-lg shadow-none hover:bg-inherit',
            row.original.is_active ? 'bg-green-50 text-green-500' : 'bg-gray-100 text-gray-600'
          )}
        >
          {row.original.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    ...(isHr
      ? [
          {
            header: 'Action',
            id: 'actions',
            size: 50,
            cell: ({ row }: any) => (
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" className="flex gap-2 py-6" aria-label="KPI actions">
                    <MoreOptionsHorizontalIcon />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-fit">
                  <Button
                    className="w-full flex items-center justify-start gap-2"
                    variant="ghost"
                    onClick={() => {
                      setEditing(row.original);
                      setFormOpen(true);
                    }}
                  >
                    <EditIcon /> Edit
                  </Button>
                  <Button
                    className="w-full flex items-center justify-start gap-2 text-red-600"
                    variant="ghost"
                    onClick={() => setDeleting(row.original)}
                  >
                    <DeleteIcon /> Delete
                  </Button>
                </PopoverContent>
              </Popover>
            ),
          } as ColumnDef<Kpi>,
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PerformanceNav />
      <PageHeader
        title="Key Performance Indicators"
        subtitle="KPIs for each job title. When HR activates a review, the KPIs for the employee's job title (plus those for all job titles) are copied into it."
      >
        {isHr && (
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <AddSquareIcon /> Add KPI
          </Button>
        )}
      </PageHeader>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center w-full sm:w-1/3 px-2 py-2 border rounded-lg">
            <SearchIcon />
            <input
              className="ml-2 h-6 border-none bg-none focus:outline-none outline-none w-full"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search KPIs…"
              aria-label="Search KPIs"
            />
          </span>
          <Select value={job} onValueChange={setJob}>
            <SelectTrigger className="w-[240px]" aria-label="Filter by job title">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectItem value={ALL}>All job titles</SelectItem>
              {positions.map(p => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="ml-auto text-sm text-gray-500">{filtered.length} KPI(s)</span>
        </div>
        <DataTable
          data={rows}
          columns={columns}
          isLoading={isLoading}
          pagination={{ total: filtered.length, pageSize: PAGE_SIZE, page, onChange: setPage }}
        />
      </Card>

      <KpiDialog open={formOpen} onOpenChange={setFormOpen} kpi={editing} />
      <ConfirmationDialog
        open={!!deleting}
        title="Delete this KPI?"
        description={`"${deleting?.title}" won't be used in new reviews. Reviews already activated keep their copy.`}
        loading={del.isPending}
        onCancel={() => setDeleting(null)}
        onOk={async () => {
          try {
            await del.mutateAsync(deleting!.id);
            toast.success('KPI deleted');
          } catch (e) {
            toast.error(perfError(e));
          } finally {
            setDeleting(null);
          }
        }}
      />
    </div>
  );
}
