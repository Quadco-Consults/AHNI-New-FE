'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Award, BarChart3, Check, ChevronsUpDown, ClipboardCheck, FileCog, ListChecks, UserCheck, Users, X } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  PART_STYLE,
  STATUS_STYLE,
  perfError,
  usePerformanceSummary,
  useSaveAppraisal,
  useStaffOptions,
  useTemplates,
  type Appraisal,
  type AppraisalStatus,
  type EvaluatorStatus,
  type StaffOption,
} from './api';

// ---------------------------------------------------------------- navigation
export function PerformanceNav() {
  const pathname = usePathname() || '';
  const { data: s } = usePerformanceSummary();
  const nav = [
    { href: '/dashboard/performance', label: 'Dashboard', icon: BarChart3 },
    { href: '/dashboard/performance/my-reviews', label: 'My Appraisals', icon: ClipboardCheck },
    { href: '/dashboard/performance/evaluations', label: 'Evaluations To Do', icon: UserCheck },
    ...(s?.is_hr
      ? [
          { href: '/dashboard/performance/reviews', label: 'All Appraisals', icon: Users },
          { href: '/dashboard/performance/templates', label: 'Templates', icon: FileCog },
        ]
      : []),
    { href: '/dashboard/performance/kpis', label: 'KPIs', icon: ListChecks },
  ];
  return (
    <nav className="border-b mb-6 overflow-x-auto">
      <div className="flex items-center gap-1">
        {nav.map(item => {
          const active = pathname === item.href || (item.href !== '/dashboard/performance' && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors',
                active ? 'border-primary text-primary' : 'border-transparent text-gray-600 hover:text-gray-900'
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Award className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        </div>
        {subtitle && <p className="text-sm text-gray-600">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- badges
const badge = 'p-1 rounded-lg font-medium shadow-none hover:bg-inherit whitespace-nowrap';
export const StatusBadge = ({ status, label }: { status: AppraisalStatus; label: string }) => (
  <Badge variant="default" className={cn(badge, STATUS_STYLE[status])}>
    {label}
  </Badge>
);
export const PartBadge = ({ status, label }: { status: EvaluatorStatus; label: string }) => (
  <Badge variant="default" className={cn(badge, PART_STYLE[status])}>
    {label}
  </Badge>
);

// ---------------------------------------------------------------- staff pickers
function StaffList({
  options,
  isSelected,
  onPick,
  exclude = [],
}: {
  options: StaffOption[];
  isSelected: (id: string) => boolean;
  onPick: (id: string) => void;
  exclude?: string[];
}) {
  return (
    <Command>
      <CommandInput placeholder="Search by name or job title…" />
      <CommandList>
        <CommandEmpty>No staff found.</CommandEmpty>
        <CommandGroup>
          {options
            .filter(o => !exclude.includes(o.id))
            .map(o => (
              <CommandItem key={o.id} value={`${o.name} ${o.position ?? ''} ${o.id}`} onSelect={() => onPick(o.id)}>
                <Check className={cn('mr-2 h-4 w-4', isSelected(o.id) ? 'opacity-100' : 'opacity-0')} />
                <span className="truncate">{o.name}</span>
                {o.position && <span className="ml-2 text-xs text-gray-500 truncate">{o.position}</span>}
              </CommandItem>
            ))}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

export function StaffPicker({
  value,
  onChange,
  options,
  placeholder = 'Select staff',
  exclude,
}: {
  value?: string;
  onChange: (id: string) => void;
  options: StaffOption[];
  placeholder?: string;
  exclude?: string[];
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find(o => o.id === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" className="w-full justify-between font-normal">
          <span className={cn('truncate', !selected && 'text-muted-foreground')}>
            {selected ? `${selected.name}${selected.position ? ` · ${selected.position}` : ''}` : placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-0 w-[--radix-popover-trigger-width] min-w-[320px]" align="start">
        <StaffList
          options={options}
          exclude={exclude}
          isSelected={id => id === value}
          onPick={id => {
            onChange(id);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export function MultiStaffPicker({
  value,
  onChange,
  options,
  exclude,
}: {
  value: string[];
  onChange: (ids: string[]) => void;
  options: StaffOption[];
  exclude?: string[];
}) {
  const byId = useMemo(() => new Map(options.map(o => [o.id, o])), [options]);
  return (
    <div className="space-y-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-between font-normal">
            <span className="text-muted-foreground">{value.length ? `${value.length} selected — add more` : 'Select peers'}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="p-0 w-[--radix-popover-trigger-width] min-w-[320px]" align="start">
          <StaffList
            options={options}
            exclude={exclude}
            isSelected={id => value.includes(id)}
            onPick={id => onChange(value.includes(id) ? value.filter(v => v !== id) : [...value, id])}
          />
        </PopoverContent>
      </Popover>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map(id => (
            <span key={id} className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2 py-1 text-xs">
              {byId.get(id)?.name ?? 'Staff'}
              <button type="button" aria-label="Remove" onClick={() => onChange(value.filter(v => v !== id))}>
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- start / edit an appraisal (HR)
const addMonths = (iso: string, months: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setMonth(d.getMonth() + months);
  d.setDate(d.getDate() - 1);
  // local date, not UTC (toISOString would shift it back a day in Nigeria)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function AppraisalFormDialog({
  open,
  onOpenChange,
  appraisal,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  appraisal?: Appraisal | null;
}) {
  const { data: staff = [] } = useStaffOptions();
  const { data: templates = [] } = useTemplates();
  const save = useSaveAppraisal();
  const [employee, setEmployee] = useState('');
  const [template, setTemplate] = useState('');
  const [cycle, setCycle] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [due, setDue] = useState('');
  const [supervisor, setSupervisor] = useState('');
  const [peers, setPeers] = useState<string[]>([]);

  const active = templates.filter(t => t.is_active || t.id === appraisal?.template.id);
  const tpl = templates.find(t => t.id === template);

  useEffect(() => {
    if (!open) return;
    const find = (type: string) => appraisal?.evaluators.filter(e => e.type === type).map(e => e.person.id || '') ?? [];
    setEmployee(appraisal?.employee.id ?? '');
    setTemplate(appraisal?.template.id ?? '');
    setCycle(appraisal?.cycle_name ?? '');
    setStart(appraisal?.period_start ?? '');
    setEnd(appraisal?.period_end ?? '');
    setDue(appraisal?.due_date ?? '');
    setSupervisor(find('supervisor')[0] ?? '');
    setPeers(find('peer'));
  }, [open, appraisal]);

  // Sensible period from the template length
  const onStart = (v: string) => {
    setStart(v);
    if (v && tpl && !end) {
      const e = addMonths(v, tpl.period_months);
      setEnd(e);
      if (!due) setDue(addMonths(e, 1));
    }
  };

  const submit = async (activate: boolean) => {
    if (!employee || !template || !start || !end || !due) return toast.error('Choose the employee and template, and fill in the dates.');
    if (tpl?.appraisal_type === '360' && peers.length === 0) return toast.error('A 360 appraisal needs at least one peer.');
    try {
      await save.mutateAsync({
        id: appraisal?.id,
        employee,
        template,
        cycle_name: cycle,
        period_start: start,
        period_end: end,
        due_date: due,
        ...(supervisor ? { supervisor } : {}),
        peers: tpl?.appraisal_type === '360' ? peers : [],
        activate,
      });
      toast.success(activate ? 'Appraisal activated. The evaluators can now start.' : 'Appraisal saved (inactive).');
      onOpenChange(false);
    } catch (e) {
      toast.error(perfError(e, 'Could not save the appraisal'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{appraisal ? 'Edit appraisal' : 'Start an appraisal'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Appraisal template *</Label>
            <Select value={template} onValueChange={v => { setTemplate(v); setCycle(''); }}>
              <SelectTrigger>
                <SelectValue placeholder="Choose the kind of appraisal" />
              </SelectTrigger>
              <SelectContent>
                {active.map(t => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} · {t.appraisal_type_label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {tpl && <p className="text-xs text-gray-500">{tpl.subtitle}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Employee *</Label>
            <StaffPicker value={employee} onChange={setEmployee} options={staff} placeholder="Select employee" />
          </div>
          <div className="space-y-1.5">
            <Label>Supervisor (main evaluator)</Label>
            <StaffPicker
              value={supervisor}
              onChange={setSupervisor}
              options={staff}
              exclude={[employee]}
              placeholder="Employee's supervisor on their profile (default)"
            />
          </div>
          {tpl?.appraisal_type === '360' && (
            <div className="space-y-1.5">
              <Label>Peers *</Label>
              <MultiStaffPicker value={peers} onChange={setPeers} options={staff} exclude={[employee, supervisor]} />
              <p className="text-xs text-gray-500">The employee sees peer feedback without peer names.</p>
            </div>
          )}
          <div className="space-y-1.5">
            <Label>Cycle name</Label>
            <Input value={cycle} onChange={e => setCycle(e.target.value)} placeholder={tpl?.name ?? 'e.g. Probation Appraisal'} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Period start *</Label>
              <Input type="date" value={start} onChange={e => onStart(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Period end *</Label>
              <Input type="date" value={end} min={start} onChange={e => setEnd(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Due date *</Label>
              <Input type="date" value={due} min={start} onChange={e => setDue(e.target.value)} />
            </div>
          </div>
          <p className="text-xs text-gray-500">
            Saving keeps it inactive so you can still change it. Activating copies the template (and the employee&apos;s
            goals and job-title KPIs where the template uses them) and opens it to the evaluators.
          </p>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button variant="outline" onClick={() => submit(false)} disabled={save.isPending}>
            Save
          </Button>
          <Button onClick={() => submit(true)} disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save & activate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
