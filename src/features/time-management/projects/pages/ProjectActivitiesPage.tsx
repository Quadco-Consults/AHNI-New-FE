/**
 * Time Management → Projects
 *
 * AHNI's projects (created in the Projects module) and the activities staff log
 * time against. HR adds activities here, one by one or by importing the
 * project's list. Each activity belongs to a location (or all locations): staff
 * see the activities of their projects at their own location.
 */

'use client';

import { useEffect, useMemo, useState } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { FolderKanban, Upload } from 'lucide-react';
import Card from '@/components/Card';
import DataTable from '@/components/Table/DataTable';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import AddSquareIcon from '@/components/icons/AddSquareIcon';
import DeleteIcon from '@/components/icons/DeleteIcon';
import EditIcon from '@/components/icons/EditIcon';
import MoreOptionsHorizontalIcon from '@/components/icons/MoreOptionsHorizontalIcon';
import SearchIcon from '@/components/icons/SearchIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ImportActivitiesDialog } from '../components/ImportActivitiesDialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
  ProjectActivity,
  TimeProject,
  useAddProjectActivity,
  useDeleteProjectActivity,
  useLocations,
  useProjectActivities,
  useTimeProjects,
  useUpdateProjectActivity,
} from '../../shared/api/timeProjects';

const STATUS_STYLE: Record<string, string> = {
  IN_PROGRESS: 'bg-green-50 text-green-500',
  PENDING: 'bg-yellow-50 text-yellow-600',
  CLOSED: 'bg-gray-50 text-gray-500',
};
const STATUS_LABEL: Record<string, string> = { IN_PROGRESS: 'In Progress', PENDING: 'Pending', CLOSED: 'Closed' };
const hours = (v?: string | number) => `${Number(v || 0).toFixed(2)}h`;
const PAGE_SIZE = 10;

type FormState = { id?: string; name: string; description: string; location: string; group: string };
const ALL = '__all__';

export function ProjectActivitiesPage() {
  const [includeClosed, setIncludeClosed] = useState(false);
  const [search, setSearch] = useState('');
  const { data: projects = [], isLoading } = useTimeProjects(includeClosed);
  const [selectedId, setSelectedId] = useState<string>();

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? projects.filter(p => `${p.title} ${p.project_id}`.toLowerCase().includes(q)) : projects;
  }, [projects, search]);
  const selected: TimeProject | undefined = projects.find(p => p.id === selectedId) ?? shown[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <FolderKanban className="h-6 w-6 text-primary" /> Projects
        </h1>
        <p className="text-gray-600 mt-2">
          Add the activities staff log time against. Each activity belongs to a location: staff see the activities
          of their projects at their own location. Projects are created in the Projects module; staff are assigned
          to projects (and their location set) in the Workforce Database.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="space-y-3 p-4 h-fit">
          <span className="flex items-center w-full px-2 py-2 border rounded-lg">
            <SearchIcon />
            <input
              className="ml-2 h-6 border-none bg-none focus:outline-none outline-none w-[100%]"
              value={search}
              onChange={e => setSearch(e.target.value)}
              type="text"
              placeholder="Search projects..."
              aria-label="Search projects"
            />
          </span>
          <label className="flex items-center justify-between text-sm text-gray-600">
            Show closed projects
            <Switch checked={includeClosed} onCheckedChange={setIncludeClosed} aria-label="Show closed projects" />
          </label>
          <div className="max-h-[560px] overflow-y-auto divide-y rounded-lg border">
            {isLoading ? (
              <p className="p-3 text-sm text-gray-500">Loading projects...</p>
            ) : shown.length === 0 ? (
              <p className="p-3 text-sm text-gray-500">No projects match.</p>
            ) : (
              shown.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={cn(
                    'w-full px-3 py-2.5 text-left hover:bg-gray-50',
                    selected?.id === p.id && 'bg-red-50 border-l-2 border-primary'
                  )}
                >
                  <p className="text-sm font-medium text-black line-clamp-2">{p.title}</p>
                  <p className="text-xs text-gray-500">
                    {p.project_id} · {p.activity_count ?? 0} activities · {p.staff_count ?? 0} staff
                  </p>
                </button>
              ))
            )}
          </div>
        </Card>

        {selected ? (
          <ProjectPanel key={selected.id} project={selected} />
        ) : (
          <Card>
            <p className="text-center text-gray-500 py-10">{isLoading ? 'Loading...' : 'Select a project.'}</p>
          </Card>
        )}
      </div>
    </div>
  );
}

function ProjectPanel({ project }: { project: TimeProject }) {
  const { data: allActivities = [], isLoading } = useProjectActivities(project.id);
  const { data: locations = [] } = useLocations();
  const [locationFilter, setLocationFilter] = useState('any');
  const [search, setSearch] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const usedLocations = useMemo(() => {
    const seen = new Map<string, string>();
    allActivities.forEach(a => seen.set(a.location ?? ALL, a.location_name));
    return Array.from(seen, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [allActivities]);
  const activities = allActivities.filter(
    a =>
      (locationFilter === 'any' || (a.location ?? ALL) === locationFilter) &&
      (!search.trim() || a.full_name.toLowerCase().includes(search.trim().toLowerCase()))
  );
  const update = useUpdateProjectActivity();
  const add = useAddProjectActivity();
  const remove = useDeleteProjectActivity();
  const [form, setForm] = useState<FormState | null>(null);
  const [toDelete, setToDelete] = useState<ProjectActivity | null>(null);
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [project.id, locationFilter, search]);

  const save = () => {
    if (!form || !form.name.trim()) return;
    const done = { onSuccess: () => setForm(null) };
    const fields = {
      name: form.name.trim(),
      description: form.description,
      group: form.group.trim(),
      location: form.location === ALL ? null : form.location,
    };
    if (form.id) update.mutate({ id: form.id, ...fields }, done);
    else add.mutate({ project: project.id, ...fields }, done);
  };

  const columns: ColumnDef<ProjectActivity>[] = [
    {
      header: 'Activity',
      id: 'name',
      size: 220,
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-black dark:text-white">{row.original.name}</p>
          {row.original.group && <p className="text-xs">{row.original.group}</p>}
          {row.original.description && <p className="text-xs text-gray-500">{row.original.description}</p>}
        </div>
      ),
    },
    {
      header: 'Location',
      id: 'location',
      size: 170,
      cell: ({ row }) => (
        <Badge
          className={cn(
            'p-1 rounded-lg whitespace-nowrap',
            row.original.location ? 'bg-blue-50 text-blue-500' : 'bg-purple-50 text-purple-500'
          )}
        >
          {row.original.location_name}
        </Badge>
      ),
    },
    {
      header: 'Hours Logged',
      id: 'hours',
      size: 110,
      cell: ({ row }) => <p className="text-center tabular-nums">{hours(row.original.hours_logged)}</p>,
    },
    {
      header: 'Entries',
      id: 'entries',
      size: 80,
      cell: ({ row }) => <p className="text-center">{row.original.entries_count}</p>,
    },
    {
      header: 'Added By',
      id: 'added_by',
      size: 150,
      cell: ({ row }) => row.original.created_by_name || 'N/A',
    },
    {
      header: 'On Timesheets',
      id: 'active',
      size: 120,
      cell: ({ row }) => (
        <div className="flex items-center justify-center gap-2">
          <Switch
            checked={row.original.is_active}
            disabled={update.isPending}
            onCheckedChange={v => update.mutate({ id: row.original.id, is_active: v })}
            aria-label={`Offer ${row.original.name} on timesheets`}
          />
          <Badge
            className={cn(
              'p-1 rounded-lg',
              row.original.is_active ? 'bg-green-50 text-green-500' : 'bg-gray-50 text-gray-500'
            )}
          >
            {row.original.is_active ? 'Offered' : 'Off'}
          </Badge>
        </div>
      ),
    },
    {
      header: 'Actions',
      id: 'actions',
      size: 80,
      cell: ({ row }) => (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" className="flex gap-2 py-6" aria-label="Activity actions">
              <MoreOptionsHorizontalIcon />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-fit">
            <div className="flex flex-col items-start justify-between gap-1">
              <Button
                className="w-full flex items-center justify-start gap-2"
                variant="ghost"
                onClick={() =>
                  setForm({
                    id: row.original.id,
                    name: row.original.name,
                    description: row.original.description,
                    group: row.original.group,
                    location: row.original.location ?? ALL,
                  })
                }
              >
                <EditIcon />
                Edit
              </Button>
              {row.original.entries_count === 0 && (
                <Button
                  className="w-full flex items-center justify-start gap-2"
                  variant="ghost"
                  onClick={() => setToDelete(row.original)}
                >
                  <DeleteIcon />
                  Delete
                </Button>
              )}
            </div>
          </PopoverContent>
        </Popover>
      ),
    },
  ];

  const rows = activities.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{project.title}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <span>{project.project_id}</span>
            <Badge className={cn('p-1 rounded-lg', STATUS_STYLE[project.status] || 'bg-gray-50 text-gray-500')}>
              {STATUS_LABEL[project.status] || project.status}
            </Badge>
            <span>· {project.staff_count ?? 0} staff assigned</span>
            <span>· {hours(project.hours_logged)} logged</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <Upload className="mr-1 h-4 w-4" /> Import List
          </Button>
          <Button onClick={() => setForm({ name: '', description: '', group: '', location: ALL })}>
            <AddSquareIcon /> Add Activity
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center w-full sm:w-1/3 px-2 py-2 border rounded-lg">
          <SearchIcon />
          <input
            className="ml-2 h-6 border-none bg-none focus:outline-none outline-none w-[100%]"
            value={search}
            onChange={e => setSearch(e.target.value)}
            type="text"
            placeholder="Search activities..."
            aria-label="Search activities"
          />
        </span>
        <Select value={locationFilter} onValueChange={setLocationFilter}>
          <SelectTrigger className="w-[240px]" aria-label="Filter by location">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">All locations ({allActivities.length})</SelectItem>
            {usedLocations.map(l => (
              <SelectItem key={l.id} value={l.id}>
                {l.name} ({allActivities.filter(a => (a.location ?? ALL) === l.id).length})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-sm text-gray-600">
          Staff see their location&apos;s activities plus &ldquo;All locations&rdquo; ones. Custom activities typed on
          a timesheet stay on that entry only.
        </p>
      </div>

      <DataTable
        data={rows}
        columns={columns}
        isLoading={isLoading}
        pagination={{ total: activities.length, pageSize: PAGE_SIZE, page, onChange: (p: number) => setPage(p) }}
      />

      <Dialog open={!!form} onOpenChange={o => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form?.id ? 'Edit Activity' : 'Add Activity'}</DialogTitle>
            <DialogDescription>
              {form?.id
                ? 'Renaming also updates the timesheet entries already recorded under this activity.'
                : `Add an activity to ${project.title}. To add many at once, use Import List.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="activity-name">Activity</Label>
              <Input
                id="activity-name"
                value={form?.name ?? ''}
                onChange={e => setForm(f => (f ? { ...f, name: e.target.value } : f))}
                placeholder="e.g. PHO/FIN/1.1"
                maxLength={255}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Location</Label>
                <Select
                  value={form?.location ?? ALL}
                  onValueChange={v => setForm(f => (f ? { ...f, location: v } : f))}
                >
                  <SelectTrigger aria-label="Location">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>All locations</SelectItem>
                    {locations
                      .filter(l => !l.name.includes('(External)'))
                      .map(l => (
                        <SelectItem key={l.id} value={l.id}>
                          {l.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="activity-group">Group (optional)</Label>
                <Input
                  id="activity-group"
                  value={form?.group ?? ''}
                  onChange={e => setForm(f => (f ? { ...f, group: e.target.value } : f))}
                  placeholder="e.g. 01-GF NAHI - HQ"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="activity-description">Description (optional)</Label>
              <Textarea
                id="activity-description"
                rows={3}
                value={form?.description ?? ''}
                onChange={e => setForm(f => (f ? { ...f, description: e.target.value } : f))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={!form?.name.trim() || update.isPending || add.isPending}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ImportActivitiesDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        projectId={project.id}
        projectTitle={project.title}
        projectCode={project.project_id}
        locations={locations}
      />

      <ConfirmationDialog
        open={!!toDelete}
        title={`Delete "${toDelete?.name ?? ''}"?`}
        description="No time has been logged against it, so it can be removed."
        loading={remove.isPending}
        onCancel={() => setToDelete(null)}
        onOk={() => toDelete && remove.mutate(toDelete.id, { onSettled: () => setToDelete(null) })}
      />
    </Card>
  );
}
