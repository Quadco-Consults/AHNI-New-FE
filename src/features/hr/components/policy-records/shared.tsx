'use client';

import { ReactNode, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { StatusPill, type PillTone } from '@/components/ui/status-pill';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Option } from './api';

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
export const fmtDate = (d?: string | null) => {
  if (!d) return '—';
  try {
    return format(parseISO(d), 'dd MMM yyyy');
  } catch {
    return d;
  }
};
export const fmtDateTime = (d?: string | null) => {
  if (!d) return '—';
  try {
    return format(parseISO(d), 'dd MMM yyyy, HH:mm');
  } catch {
    return d;
  }
};
export const naira = (v?: string | number | null) => {
  if (v === null || v === undefined || v === '') return '—';
  const n = Number(v);
  if (Number.isNaN(n)) return String(v);
  return `N${n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
export const monthLabel = (ym?: string | null) => {
  if (!ym) return 'Next payroll';
  try {
    return format(parseISO(`${ym}-01`), 'MMM yyyy');
  } catch {
    return ym;
  }
};

// ---------------------------------------------------------------------------
// Status pills
// ---------------------------------------------------------------------------
const TONES: Record<string, PillTone> = {
  pending: 'amber',
  pending_md: 'amber',
  approved: 'green',
  active: 'green',
  completed: 'blue',
  rejected: 'red',
  cancelled: 'gray',
  ceased: 'gray',
};

export function RecordStatus({ status, label }: { status: string; label?: string }) {
  return <StatusPill status={status} label={label || status} tone={TONES[status] ?? 'gray'} />;
}

// ---------------------------------------------------------------------------
// Layout pieces
// ---------------------------------------------------------------------------
export function PageHeader({
  icon,
  title,
  description,
  actions,
}: {
  icon: ReactNode;
  title: string;
  description: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-3xl">
        <div className="flex items-center gap-2 mb-1">
          {icon}
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        </div>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Field({
  label,
  help,
  error,
  required,
  children,
  htmlFor,
}: {
  label: string;
  help?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="text-red-600"> *</span>}
      </Label>
      {children}
      {help && <p className="text-xs text-gray-500">{help}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function ErrorBox({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      {message}
    </div>
  );
}

export function InfoBox({ children, tone = 'blue' }: { children: ReactNode; tone?: 'blue' | 'amber' }) {
  return (
    <div
      className={cn(
        'rounded-md border px-3 py-2 text-sm',
        tone === 'amber' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-blue-200 bg-blue-50 text-blue-900'
      )}
    >
      {children}
    </div>
  );
}

export function EmptyRow({ children }: { children: ReactNode }) {
  return <div className="text-center text-sm text-gray-500 py-10 px-4">{children}</div>;
}

/** A button that, when it can't be used, stays visible, disabled, with the reason under / beside it. */
export function GuardedButton({
  reason,
  children,
  className,
  ...props
}: React.ComponentProps<typeof Button> & { reason?: string | false | null }) {
  const blocked = !!reason;
  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <Button {...props} disabled={props.disabled || blocked} title={blocked ? String(reason) : props.title} className={className}>
        {children}
      </Button>
      {blocked && <span className="text-[11px] leading-4 text-gray-500 max-w-[16rem]">{reason}</span>}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Searchable picker
// ---------------------------------------------------------------------------
export function Picker({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  loading,
  id,
  allowClear,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder?: string;
  loading?: boolean;
  id?: string;
  allowClear?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find(o => o.id === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal">
          <span className={cn('truncate', !selected && 'text-gray-500')}>
            {selected ? selected.name : loading ? 'Loading...' : placeholder}
          </span>
          <ChevronsUpDown className="h-4 w-4 opacity-50 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-0 w-[--radix-popover-trigger-width] min-w-[260px]" align="start">
        <Command>
          <CommandInput placeholder="Search..." />
          <CommandList>
            <CommandEmpty>No match.</CommandEmpty>
            <CommandGroup>
              {allowClear && value && (
                <CommandItem
                  value="__clear__"
                  onSelect={() => {
                    onChange('');
                    setOpen(false);
                  }}
                >
                  <span className="text-gray-500">No change</span>
                </CommandItem>
              )}
              {options.map(o => (
                <CommandItem
                  key={o.id}
                  value={`${o.name} ${o.id}`}
                  onSelect={() => {
                    onChange(o.id);
                    setOpen(false);
                  }}
                >
                  <Check className={cn('mr-2 h-4 w-4', o.id === value ? 'opacity-100' : 'opacity-0')} />
                  {o.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ---------------------------------------------------------------------------
// Approve / reject dialog (decision + comment)
// ---------------------------------------------------------------------------
export function DecisionDialog({
  open,
  onOpenChange,
  title,
  description,
  decision,
  commentRequired,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: ReactNode;
  decision: 'approve' | 'reject';
  commentRequired?: boolean;
  onConfirm: (comment: string) => Promise<void>;
}) {
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const close = (v: boolean) => {
    if (!v) {
      setComment('');
      setError('');
    }
    onOpenChange(v);
  };
  const confirm = async () => {
    if (commentRequired && !comment.trim()) {
      setError('Say why, so the person who made the change knows what to fix.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onConfirm(comment.trim());
      close(false);
    } catch (e: any) {
      setError(e?.message || 'That did not work. Try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription asChild><div>{description}</div></DialogDescription>}
        </DialogHeader>
        <Field label={decision === 'reject' ? 'Reason' : 'Comment'} required={commentRequired} htmlFor="decision-comment">
          <Textarea
            id="decision-comment"
            rows={3}
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder={decision === 'reject' ? 'Why is this rejected?' : 'Optional'}
          />
        </Field>
        <ErrorBox message={error} />
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant={decision === 'reject' ? 'destructive' : 'default'} onClick={confirm} disabled={busy}>
            {busy ? 'Saving...' : decision === 'reject' ? 'Reject' : 'Approve'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Status filter tabs used on the list pages. */
export function StatusTabs({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <div className="inline-flex flex-wrap rounded-md border bg-white p-0.5" role="tablist">
      {options.map(([v, label]) => (
        <button
          key={v || 'all'}
          type="button"
          role="tab"
          aria-selected={value === v}
          onClick={() => onChange(v)}
          className={cn(
            'px-3 py-1.5 text-sm rounded',
            value === v ? 'bg-primary text-primary-foreground' : 'text-gray-700 hover:bg-gray-100'
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
