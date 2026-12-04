'use client';

import { useMemo, useState } from 'react';
import { addDays, addMonths, format, parseISO, subDays } from 'date-fns';
import { Plus, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  ACTING_CESSATION_REASONS,
  POLICY,
  clean,
  post,
  useActingAppointments,
  useEmployeeOptions,
  useMe,
  usePositionOptions,
  useRecordsRefresh,
  type ActingAppointment,
} from './api';
import { DecisionDialog, EmptyRow, ErrorBox, Field, GuardedButton, InfoBox, PageHeader, Picker, RecordStatus, StatusTabs, fmtDate, naira } from './shared';

const iso = (d: Date) => format(d, 'yyyy-MM-dd');
const safe = (s: string) => {
  try {
    return s ? parseISO(s) : null;
  } catch {
    return null;
  }
};
/** Day 61 of the acting period (5.6.5.1). */
const allowanceStart = (start: string) => {
  const d = safe(start);
  return d ? addDays(d, POLICY.ACTING_ALLOWANCE_FROM_DAY - 1) : null;
};

const EMPTY = {
  employee: '',
  position: '',
  position_title: '',
  substantive_holder: '',
  reason: 'absence',
  absence_start: '',
  absence_end: '',
  start_date: '',
  end_date: '',
  base_salary: '',
  allowance_percent: '10',
  notes: '',
};

function CreateActingDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const employees = useEmployeeOptions(open);
  const positions = usePositionOptions(open);
  const refresh = useRecordsRefresh();
  const set = (k: keyof typeof EMPTY) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const close = (v: boolean) => {
    if (!v) {
      setForm(EMPTY);
      setError('');
    }
    onOpenChange(v);
  };

  const start = safe(form.start_date);
  const latestEnd = start ? subDays(addMonths(start, POLICY.ACTING_INITIAL_MONTHS), 1) : null;
  const day61 = allowanceStart(form.start_date);
  const end = safe(form.end_date);
  const pct = Math.min(Number(form.allowance_percent) || 0, POLICY.ACTING_ALLOWANCE_MAX_PERCENT);
  const monthly = Number(form.base_salary) > 0 ? (Number(form.base_salary) * pct) / 100 : null;

  const submit = async () => {
    if (!form.employee) return setError('Choose the employee who will act.');
    if (!form.position && !form.position_title.trim()) return setError('Choose the position, or type its title.');
    if (!form.start_date || !form.end_date) return setError('Enter the acting period.');
    if (Number(form.allowance_percent) > POLICY.ACTING_ALLOWANCE_MAX_PERCENT)
      return setError(`The acting allowance can't be more than ${POLICY.ACTING_ALLOWANCE_MAX_PERCENT}% of basic salary (5.6.5.1).`);
    setBusy(true);
    setError('');
    try {
      const body = { ...form };
      if (body.reason === 'vacancy') {
        body.absence_start = '';
        body.absence_end = '';
      }
      await post('hr/acting-appointments/', clean(body), 'The acting appointment could not be saved.');
      toast.success('Acting appointment saved. It now goes to the Managing Director.');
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
          <DialogTitle>New acting appointment</DialogTitle>
          <DialogDescription>
            For a vacant position or a position holder away for {POLICY.ACTING_MIN_ABSENCE_WEEKS} consecutive weeks or more.
            The Managing Director approves it (Manual 5.6.5).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Field label="Acting employee" required htmlFor="ac-employee">
            <Picker id="ac-employee" value={form.employee} onChange={set('employee')} options={employees.data || []} loading={employees.isLoading} placeholder="Choose employee" />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Position acted in" htmlFor="ac-position">
              <Picker id="ac-position" value={form.position} onChange={set('position')} options={positions.data || []} loading={positions.isLoading} placeholder="Choose position" allowClear />
            </Field>
            <Field label="Position title" htmlFor="ac-title" help="If the position is not in the list.">
              <Input id="ac-title" value={form.position_title} onChange={e => set('position_title')(e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Reason" required htmlFor="ac-reason">
              <Select value={form.reason} onValueChange={set('reason')}>
                <SelectTrigger id="ac-reason">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="absence">Extended absence of the position holder</SelectItem>
                  <SelectItem value="vacancy">Position is vacant</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Substantive position holder" htmlFor="ac-holder">
              <Picker id="ac-holder" value={form.substantive_holder} onChange={set('substantive_holder')} options={employees.data || []} loading={employees.isLoading} placeholder="Optional" allowClear />
            </Field>
          </div>
          {form.reason === 'absence' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Absence starts" required htmlFor="ac-abs-start">
                <Input id="ac-abs-start" type="date" value={form.absence_start} onChange={e => set('absence_start')(e.target.value)} />
              </Field>
              <Field
                label="Absence ends (expected)"
                required
                htmlFor="ac-abs-end"
                help={`At least ${POLICY.ACTING_MIN_ABSENCE_WEEKS} consecutive weeks. For a shorter absence the supervisor nominates staff to cover the duties (5.6.5.1).`}
              >
                <Input id="ac-abs-end" type="date" value={form.absence_end} onChange={e => set('absence_end')(e.target.value)} />
              </Field>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Acting from" required htmlFor="ac-start">
              <Input id="ac-start" type="date" value={form.start_date} onChange={e => set('start_date')(e.target.value)} />
            </Field>
            <Field
              label="Acting until"
              required
              htmlFor="ac-end"
              help={`The first period is at most ${POLICY.ACTING_INITIAL_MONTHS} months${latestEnd ? `, so by ${format(latestEnd, 'dd MMM yyyy')}` : ''}. The MD can renew it once for up to ${POLICY.ACTING_RENEWAL_MONTHS} more months (5.6.5.2).`}
            >
              <Input id="ac-end" type="date" value={form.end_date} onChange={e => set('end_date')(e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Monthly basic salary (N)" htmlFor="ac-base" help="Leave empty to use the employee's current basic from their active compensation spreads.">
              <Input id="ac-base" type="number" min="0" step="0.01" value={form.base_salary} onChange={e => set('base_salary')(e.target.value)} />
            </Field>
            <Field label="Acting allowance (%)" htmlFor="ac-pct" help={`At most ${POLICY.ACTING_ALLOWANCE_MAX_PERCENT}% of basic salary (5.6.5.1).`}>
              <Input id="ac-pct" type="number" min="0" max={POLICY.ACTING_ALLOWANCE_MAX_PERCENT} step="0.5" value={form.allowance_percent} onChange={e => set('allowance_percent')(e.target.value)} />
            </Field>
          </div>
          {day61 && (
            <InfoBox>
              The acting allowance starts on day {POLICY.ACTING_ALLOWANCE_FROM_DAY}, <strong>{format(day61, 'dd MMM yyyy')}</strong>
              {monthly !== null && `, at ${naira(monthly)} a month`}.
              {end && end < day61 && ' This period ends before then, so no allowance is paid.'} (5.6.5.1)
            </InfoBox>
          )}
          <Field label="Notes" htmlFor="ac-notes">
            <Textarea id="ac-notes" rows={2} value={form.notes} onChange={e => set('notes')(e.target.value)} />
          </Field>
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

function RenewDialog({ appt, onClose }: { appt: ActingAppointment | null; onClose: () => void }) {
  const [endDate, setEndDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const refresh = useRecordsRefresh();
  const current = appt ? safe(appt.end_date) : null;
  const latest = current ? addMonths(current, POLICY.ACTING_RENEWAL_MONTHS) : null;
  const close = () => {
    setEndDate('');
    setError('');
    onClose();
  };
  const submit = async () => {
    if (!appt) return;
    if (!endDate) return setError('Enter the new end date.');
    setBusy(true);
    setError('');
    try {
      await post(`hr/acting-appointments/${appt.id}/renew/`, { end_date: endDate }, 'The acting appointment could not be renewed.');
      toast.success('Acting appointment renewed');
      await refresh();
      close();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={!!appt} onOpenChange={v => !v && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Renew acting appointment</DialogTitle>
          <DialogDescription>
            An acting appointment can be renewed once, for up to {POLICY.ACTING_RENEWAL_MONTHS} more months (5.6.5.2). After
            that, confirm the employee in the position, recruit, or end it.
          </DialogDescription>
        </DialogHeader>
        <Field
          label="New end date"
          required
          htmlFor="rn-end"
          help={current ? `Currently ends ${format(current, 'dd MMM yyyy')}${latest ? `; at the latest ${format(latest, 'dd MMM yyyy')}` : ''}.` : undefined}
        >
          <Input id="rn-end" type="date" min={current ? iso(addDays(current, 1)) : undefined} value={endDate} onChange={e => setEndDate(e.target.value)} />
        </Field>
        <ErrorBox message={error} />
        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? 'Saving...' : 'Renew'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CeaseDialog({ appt, onClose }: { appt: ActingAppointment | null; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(iso(new Date()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const refresh = useRecordsRefresh();
  const close = () => {
    setReason('');
    setDate(iso(new Date()));
    setError('');
    onClose();
  };
  const submit = async () => {
    if (!appt) return;
    if (!reason) return setError('Choose why the acting appointment ends.');
    setBusy(true);
    setError('');
    try {
      await post(`hr/acting-appointments/${appt.id}/cease/`, { reason, date }, 'The acting appointment could not be ended.');
      toast.success('Acting appointment ended. Pay reverts from that date.');
      await refresh();
      close();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={!!appt} onOpenChange={v => !v && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>End acting appointment</DialogTitle>
          <DialogDescription>
            The acting allowance stops and a Personnel Action Report is written (5.6.5.3).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Field label="Reason" required htmlFor="ce-reason">
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger id="ce-reason">
                <SelectValue placeholder="Why does it end?" />
              </SelectTrigger>
              <SelectContent>
                {ACTING_CESSATION_REASONS.map(([v, l]) => (
                  <SelectItem key={v} value={v}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Last day acting" required htmlFor="ce-date">
            <Input id="ce-date" type="date" min={appt?.start_date} value={date} onChange={e => setDate(e.target.value)} />
          </Field>
          <ErrorBox message={error} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={submit} disabled={busy}>
            {busy ? 'Saving...' : 'End appointment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const STATUS_FILTERS: [string, string][] = [
  ['pending_md', 'Waiting for MD'],
  ['active', 'Active'],
  ['ceased', 'Ended'],
  ['rejected', 'Rejected'],
  ['', 'All'],
];

export default function ActingAppointmentsPage() {
  const me = useMe();
  const isHr = !!me.data?.isHr;
  const isMd = !!me.data?.isMd;
  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);
  const [deciding, setDeciding] = useState<{ a: ActingAppointment; decision: 'approve' | 'reject' } | null>(null);
  const [renewing, setRenewing] = useState<ActingAppointment | null>(null);
  const [ceasing, setCeasing] = useState<ActingAppointment | null>(null);
  const refresh = useRecordsRefresh();
  const { data = [], isLoading, error } = useActingAppointments(status ? { status } : {});
  const checking = me.isLoading ? 'Checking your access...' : '';
  const mdReason = checking || (isMd ? '' : 'Only the Managing Director can decide or renew.');
  const hrReason = checking || (isHr ? '' : 'Only HR can record or end acting appointments.');

  const rows = useMemo(() => data, [data]);

  const decide = async (comment: string) => {
    if (!deciding) return;
    await post(`hr/acting-appointments/${deciding.a.id}/md-decision/`, { decision: deciding.decision, comment }, 'The decision could not be saved.');
    toast.success(deciding.decision === 'approve' ? 'Acting appointment approved' : 'Acting appointment rejected');
    await refresh();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<UserCog className="h-6 w-6 text-blue-600" />}
        title="Acting Appointments"
        description={`An employee acts in a vacant position, or for a position holder away ${POLICY.ACTING_MIN_ABSENCE_WEEKS} weeks or more. The MD approves; the first period is up to ${POLICY.ACTING_INITIAL_MONTHS} months and can be renewed once. An acting allowance of up to ${POLICY.ACTING_ALLOWANCE_MAX_PERCENT}% of basic is paid from day ${POLICY.ACTING_ALLOWANCE_FROM_DAY} (Manual 5.6.5).`}
        actions={
          <GuardedButton reason={hrReason} onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> New acting appointment
          </GuardedButton>
        }
      />

      <StatusTabs value={status} onChange={setStatus} options={STATUS_FILTERS} />

      <ErrorBox message={error ? 'The acting appointments could not be loaded. Refresh the page to try again.' : undefined} />

      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <EmptyRow>Loading...</EmptyRow>
        ) : rows.length === 0 ? (
          <EmptyRow>No acting appointments match.</EmptyRow>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Acting employee</TableHead>
                  <TableHead>Position</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Allowance</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(a => {
                  const renewBlock = mdReason || (a.renewal_count >= POLICY.ACTING_MAX_RENEWALS ? 'Already renewed once (5.6.5.2).' : '');
                  return (
                    <TableRow key={a.id}>
                      <TableCell>
                        <div className="font-medium">{a.employee_detail?.name || '—'}</div>
                        {a.substantive_holder_detail && (
                          <div className="text-xs text-gray-500">For {a.substantive_holder_detail.name}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div>{a.position_title || '—'}</div>
                        <div className="text-xs text-gray-500">{a.reason === 'vacancy' ? 'Vacant position' : 'Position holder absent'}</div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div>
                          {fmtDate(a.start_date)} - {fmtDate(a.ceased_on || a.end_date)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {a.renewal_count > 0 ? 'Renewed once' : 'First period'}
                          {a.ceased_on && ` - ended early`}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="tabular-nums">
                          {naira(a.monthly_allowance)} <span className="text-gray-500">/ month</span>
                        </div>
                        <div className="text-xs text-gray-500">
                          {Number(a.allowance_percent)}% of {naira(a.base_salary)}, from {fmtDate(a.allowance_start_date)} (day {POLICY.ACTING_ALLOWANCE_FROM_DAY})
                        </div>
                      </TableCell>
                      <TableCell>
                        <RecordStatus status={a.status} label={a.status_display} />
                        {a.cessation_reason && (
                          <div className="text-xs text-gray-500 mt-1">
                            {ACTING_CESSATION_REASONS.find(([v]) => v === a.cessation_reason)?.[1]}
                          </div>
                        )}
                        {a.md_comment && <div className="text-xs text-gray-500 mt-1 max-w-[14rem]">MD: {a.md_comment}</div>}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {a.status === 'pending_md' && (
                          <div className="inline-flex gap-2">
                            <Button size="sm" disabled={!!mdReason} title={mdReason || undefined} onClick={() => setDeciding({ a, decision: 'approve' })}>
                              Approve
                            </Button>
                            <Button size="sm" variant="outline" disabled={!!mdReason} title={mdReason || undefined} onClick={() => setDeciding({ a, decision: 'reject' })}>
                              Reject
                            </Button>
                          </div>
                        )}
                        {a.status === 'active' && (
                          <div className="inline-flex gap-2">
                            <Button size="sm" variant="outline" disabled={!!renewBlock} title={renewBlock || undefined} onClick={() => setRenewing(a)}>
                              Renew
                            </Button>
                            <Button size="sm" variant="outline" disabled={!!hrReason} title={hrReason || undefined} onClick={() => setCeasing(a)}>
                              End
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
      {(mdReason || hrReason) && rows.some(a => a.status === 'pending_md' || a.status === 'active') && (
        <p className="text-xs text-gray-500">
          {[mdReason, hrReason].filter(Boolean).join(' ')} Hover a disabled button to see why it is unavailable.
        </p>
      )}

      <CreateActingDialog open={creating} onOpenChange={setCreating} />
      <RenewDialog appt={renewing} onClose={() => setRenewing(null)} />
      <CeaseDialog appt={ceasing} onClose={() => setCeasing(null)} />
      <DecisionDialog
        open={deciding !== null}
        onOpenChange={v => !v && setDeciding(null)}
        decision={deciding?.decision || 'approve'}
        title={deciding ? `${deciding.decision === 'approve' ? 'Approve' : 'Reject'} acting appointment for ${deciding.a.employee_detail?.name || 'employee'}` : ''}
        description={
          deciding?.decision === 'approve'
            ? `The appointment becomes active. The allowance of ${naira(deciding.a.monthly_allowance)} a month is paid from ${fmtDate(deciding.a.allowance_start_date)}, and a Personnel Action Report is written.`
            : 'The appointment will not go ahead.'
        }
        onConfirm={decide}
      />
    </div>
  );
}
