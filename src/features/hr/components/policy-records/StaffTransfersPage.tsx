'use client';

import { useState } from 'react';
import { ArrowRightLeft, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  clean,
  post,
  useDepartmentOptions,
  useEmployeeOptions,
  useLocationOptions,
  useMe,
  usePositionOptions,
  useProjectOptions,
  useRecordsRefresh,
  useStaffTransfers,
  type Option,
  type StaffTransfer,
} from './api';
import { DecisionDialog, EmptyRow, ErrorBox, Field, GuardedButton, InfoBox, PageHeader, Picker, RecordStatus, StatusTabs, fmtDate } from './shared';

const EMPTY = {
  employee: '',
  to_designation: '',
  to_department: '',
  to_location: '',
  to_project: '',
  effective_date: '',
  reason: '',
  salary_change: false,
};

const TARGETS: { key: 'to_designation' | 'to_department' | 'to_location' | 'to_project'; prev: string; label: string }[] = [
  { key: 'to_designation', prev: 'designation', label: 'Position' },
  { key: 'to_department', prev: 'department', label: 'Department' },
  { key: 'to_location', prev: 'location', label: 'Location' },
  { key: 'to_project', prev: 'project', label: 'Project' },
];

function CreateTransferDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const employees = useEmployeeOptions(open);
  const options: Record<string, { data?: Option[]; isLoading: boolean }> = {
    to_designation: usePositionOptions(open),
    to_department: useDepartmentOptions(open),
    to_location: useLocationOptions(open),
    to_project: useProjectOptions(open),
  };
  const refresh = useRecordsRefresh();
  const set = (k: keyof typeof EMPTY) => (v: any) => setForm(f => ({ ...f, [k]: v }));

  const close = (v: boolean) => {
    if (!v) {
      setForm(EMPTY);
      setError('');
    }
    onOpenChange(v);
  };

  const submit = async () => {
    if (!form.employee) return setError('Choose the employee.');
    if (!TARGETS.some(t => form[t.key])) return setError('Say what changes with the transfer: position, department, location or project.');
    if (!form.effective_date) return setError('Enter the date the transfer takes effect.');
    if (!form.reason.trim()) return setError('Give the reason for the transfer.');
    setBusy(true);
    setError('');
    try {
      await post('hr/staff-transfers/', clean(form), 'The transfer could not be saved.');
      toast.success('Transfer saved. It now goes to the Managing Director.');
      await refresh();
      close(false);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New staff transfer</DialogTitle>
          <DialogDescription>
            Any transfer needs the Managing Director&apos;s review and approval. The staff record changes only once the MD
            approves (Manual 5.6.4).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Field label="Employee" required htmlFor="tr-employee">
            <Picker id="tr-employee" value={form.employee} onChange={set('employee')} options={employees.data || []} loading={employees.isLoading} placeholder="Choose employee" />
          </Field>
          <p className="text-sm text-gray-600">Choose only what changes; leave the rest as &ldquo;No change&rdquo;.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {TARGETS.map(t => (
              <Field key={t.key} label={`New ${t.label.toLowerCase()}`} htmlFor={`tr-${t.key}`}>
                <Picker
                  id={`tr-${t.key}`}
                  value={form[t.key]}
                  onChange={set(t.key)}
                  options={options[t.key].data || []}
                  loading={options[t.key].isLoading}
                  placeholder="No change"
                  allowClear
                />
              </Field>
            ))}
          </div>
          <Field label="Effective date" required htmlFor="tr-date">
            <Input id="tr-date" type="date" value={form.effective_date} onChange={e => set('effective_date')(e.target.value)} />
          </Field>
          <Field label="Reason" required htmlFor="tr-reason">
            <Textarea id="tr-reason" rows={3} value={form.reason} onChange={e => set('reason')(e.target.value)} />
          </Field>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={form.salary_change} onCheckedChange={v => set('salary_change')(v === true)} className="mt-0.5" />
            <span>
              Involves a salary change
              <span className="block text-xs text-gray-500">
                Update the compensation spread separately; that change gets its own Personnel Action Report (5.3.2).
              </span>
            </span>
          </label>
          <ErrorBox message={error} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? 'Saving...' : 'Send to MD'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const STATUS_FILTERS: [string, string][] = [
  ['pending_md', 'Waiting for MD'],
  ['scheduled', 'Approved, not yet in effect'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
  ['', 'All'],
];

/** "Old -> New" lines; the new names come from the lookup lists. */
function ChangeLines({ t, lookups }: { t: StaffTransfer; lookups: Record<string, Option[] | undefined> }) {
  const lines = TARGETS.filter(x => t[x.key]).map(x => {
    const to = lookups[x.key]?.find(o => o.id === t[x.key])?.name || 'Changed';
    const from = t.previous?.[x.prev]?.name || 'None';
    return (
      <div key={x.key}>
        <span className="text-gray-500">{x.label}:</span> {from} <span className="text-gray-400">to</span>{' '}
        <span className="font-medium">{to}</span>
      </div>
    );
  });
  return <div className="text-sm space-y-0.5">{lines.length ? lines : '—'}</div>;
}

export default function StaffTransfersPage() {
  const me = useMe();
  const isHr = !!me.data?.isHr;
  const isMd = !!me.data?.isMd;
  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);
  const [deciding, setDeciding] = useState<{ t: StaffTransfer; decision: 'approve' | 'reject' } | null>(null);
  const refresh = useRecordsRefresh();
  const { data = [], isLoading, error } = useStaffTransfers(status ? { status } : {});
  const lookups = {
    to_designation: usePositionOptions(data.length > 0).data,
    to_department: useDepartmentOptions(data.length > 0).data,
    to_location: useLocationOptions(data.length > 0).data,
    to_project: useProjectOptions(data.length > 0).data,
  };
  const checking = me.isLoading ? 'Checking your access...' : '';
  const mdReason = checking || (isMd ? '' : 'Only the Managing Director can approve a transfer (5.6.4).');
  const hrReason = checking || (isHr ? '' : 'Only HR can record a transfer.');

  const decide = async (comment: string) => {
    if (!deciding) return;
    const saved: any = await post(`hr/staff-transfers/${deciding.t.id}/md-decision/`, { decision: deciding.decision, comment }, 'The decision could not be saved.');
    // a transfer approved ahead of its effective date changes the staff record on that date
    toast.success(deciding.decision !== 'approve' ? 'Transfer rejected'
      : saved?.status === 'scheduled' ? 'Transfer approved. It changes the staff record on its effective date.'
      : 'Transfer approved and applied to the staff record');
    await refresh();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<ArrowRightLeft className="h-6 w-6 text-blue-600" />}
        title="Staff Transfers"
        description="Moves to another position, department, location or project. HR records the transfer; the Managing Director reviews and approves it, and approval updates the staff record and writes a Personnel Action Report (Manual 5.6.4)."
        actions={
          <GuardedButton reason={hrReason} onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> New transfer
          </GuardedButton>
        }
      />

      <StatusTabs value={status} onChange={setStatus} options={STATUS_FILTERS} />

      <ErrorBox message={error ? 'The transfers could not be loaded. Refresh the page to try again.' : undefined} />

      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <EmptyRow>Loading...</EmptyRow>
        ) : data.length === 0 ? (
          <EmptyRow>No transfers match.</EmptyRow>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Changes</TableHead>
                  <TableHead>Effective</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map(t => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div className="font-medium">{t.employee_detail?.name || '—'}</div>
                      {t.reason && <div className="text-xs text-gray-500 line-clamp-2 max-w-xs">{t.reason}</div>}
                    </TableCell>
                    <TableCell>
                      <ChangeLines t={t} lookups={lookups} />
                      {t.salary_change && <div className="text-xs text-amber-700 mt-1">Involves a salary change</div>}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(t.effective_date)}</TableCell>
                    <TableCell>
                      <RecordStatus status={t.status} label={t.status_display} />
                      {t.md_comment && <div className="text-xs text-gray-500 mt-1 max-w-[14rem]">MD: {t.md_comment}</div>}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {t.status === 'pending_md' && (
                        <div className="inline-flex gap-2">
                          <Button size="sm" disabled={!!mdReason} title={mdReason || undefined} onClick={() => setDeciding({ t, decision: 'approve' })}>
                            Approve
                          </Button>
                          <Button size="sm" variant="outline" disabled={!!mdReason} title={mdReason || undefined} onClick={() => setDeciding({ t, decision: 'reject' })}>
                            Reject
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
      {mdReason && data.some(t => t.status === 'pending_md') && <p className="text-xs text-gray-500">{mdReason}</p>}

      <CreateTransferDialog open={creating} onOpenChange={setCreating} />
      <DecisionDialog
        open={deciding !== null}
        onOpenChange={v => !v && setDeciding(null)}
        decision={deciding?.decision || 'approve'}
        title={deciding ? `${deciding.decision === 'approve' ? 'Approve' : 'Reject'} transfer for ${deciding.t.employee_detail?.name || 'employee'}` : ''}
        description={
          deciding?.decision === 'approve' ? (
            <InfoBox>The staff record is updated straight away and a Personnel Action Report is written.</InfoBox>
          ) : (
            'The staff record stays as it is.'
          )
        }
        onConfirm={decide}
      />
    </div>
  );
}
