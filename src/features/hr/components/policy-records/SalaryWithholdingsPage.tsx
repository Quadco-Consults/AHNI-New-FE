'use client';

import { useMemo, useState } from 'react';
import { Plus, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  WITHHOLDING_REASONS,
  clean,
  post,
  useEmployeeOptions,
  useMe,
  useRecordsRefresh,
  useWithholdings,
  type SalaryWithholding,
} from './api';
import { EmptyRow, ErrorBox, Field, GuardedButton, PageHeader, Picker, RecordStatus, StatusTabs, fmtDate, monthLabel, naira } from './shared';

const STATUS_FILTERS: [string, string][] = [
  ['active', 'Active'],
  ['completed', 'Recovered in full'],
  ['cancelled', 'Cancelled'],
  ['', 'All'],
];
const STATUS_LABELS: Record<string, string> = { active: 'Active', completed: 'Recovered in full', cancelled: 'Cancelled' };

const EMPTY = { employee: '', reason: '', description: '', amount: '', monthly_amount: '', start_month: '', source_reference: '' };

function CreateWithholdingDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const employees = useEmployeeOptions(open);
  const refresh = useRecordsRefresh();
  const set = (k: keyof typeof EMPTY) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const close = (v: boolean) => {
    if (!v) {
      setForm(EMPTY);
      setError('');
    }
    onOpenChange(v);
  };

  const submit = async () => {
    if (!form.employee) return setError('Choose the employee.');
    if (!form.reason) return setError('Choose why the amount is withheld.');
    if (!(Number(form.amount) > 0)) return setError('Enter the amount to recover; it must be more than zero.');
    setBusy(true);
    setError('');
    try {
      await post('hr/salary-withholdings/', clean(form), 'The withholding could not be saved.');
      toast.success('Salary withholding recorded. Payroll will deduct it.');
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
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Record a salary withholding</DialogTitle>
          <DialogDescription>
            Payroll recovers this amount from the employee&apos;s net pay, never more than what is left to pay that month
            (Manual 5.3.6).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Field label="Employee" required htmlFor="wh-employee">
            <Picker id="wh-employee" value={form.employee} onChange={set('employee')} options={employees.data || []} loading={employees.isLoading} placeholder="Choose employee" />
          </Field>
          <Field label="Reason" required htmlFor="wh-reason">
            <Select value={form.reason} onValueChange={set('reason')}>
              <SelectTrigger id="wh-reason">
                <SelectValue placeholder="Why is pay withheld?" />
              </SelectTrigger>
              <SelectContent>
                {WITHHOLDING_REASONS.map(([v, l]) => (
                  <SelectItem key={v} value={v}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Amount to recover (N)" required htmlFor="wh-amount" help="Salary advances are not permitted (5.3.5), so this only recovers money owed.">
              <Input id="wh-amount" type="number" min="0" step="0.01" value={form.amount} onChange={e => set('amount')(e.target.value)} />
            </Field>
            <Field label="Monthly instalment (N)" htmlFor="wh-monthly" help="Leave empty to recover the whole amount in the next payroll.">
              <Input id="wh-monthly" type="number" min="0" step="0.01" value={form.monthly_amount} onChange={e => set('monthly_amount')(e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="First payroll month" htmlFor="wh-start" help="Leave empty to start with the next payroll.">
              <Input id="wh-start" type="month" value={form.start_month} onChange={e => set('start_month')(e.target.value)} />
            </Field>
            <Field label="Source reference" htmlFor="wh-ref" help="For example the travel advance or ticket number.">
              <Input id="wh-ref" value={form.source_reference} onChange={e => set('source_reference')(e.target.value)} maxLength={120} />
            </Field>
          </div>
          <Field label="Description" htmlFor="wh-desc">
            <Textarea id="wh-desc" rows={3} value={form.description} onChange={e => set('description')(e.target.value)} />
          </Field>
          <ErrorBox message={error} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? 'Saving...' : 'Save withholding'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function SalaryWithholdingsPage() {
  const [status, setStatus] = useState('active');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState('');
  const me = useMe();
  const refresh = useRecordsRefresh();
  const { data = [], isLoading, error } = useWithholdings(status ? { status } : {});
  const isHr = !!me.data?.isHr;
  const hrReason = me.isLoading ? 'Checking your access...' : isHr ? '' : 'Only HR can record or cancel salary withholdings.';

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter(r =>
      [r.employee_detail?.name, r.reason_display, r.source_reference, r.description].filter(Boolean).some(v => String(v).toLowerCase().includes(q))
    );
  }, [data, search]);

  const cancel = async (w: SalaryWithholding) => {
    if (!window.confirm(`Cancel the withholding for ${w.employee_detail?.name || 'this employee'}? Payroll will stop deducting it.`)) return;
    setBusyId(w.id);
    try {
      await post(`hr/salary-withholdings/${w.id}/cancel/`, {}, 'The withholding could not be cancelled.');
      toast.success('Withholding cancelled');
      await refresh();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<Wallet className="h-6 w-6 text-blue-600" />}
        title="Salary Withholdings"
        description="Amounts AHNi recovers through payroll: unretired advances, payments made on the employee's behalf, lost equipment, unmet handover and similar (Manual 5.3.6). Each payroll deducts the monthly instalment until the amount is recovered."
        actions={
          <GuardedButton reason={hrReason} onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> Record withholding
          </GuardedButton>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusTabs value={status} onChange={setStatus} options={STATUS_FILTERS} />
        <Input className="w-full sm:w-72" placeholder="Search by employee or reason" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search withholdings" />
      </div>

      <ErrorBox message={error ? 'The withholdings could not be loaded. Refresh the page to try again.' : undefined} />

      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <EmptyRow>Loading withholdings...</EmptyRow>
        ) : rows.length === 0 ? (
          <EmptyRow>No withholdings match.</EmptyRow>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Monthly</TableHead>
                  <TableHead className="text-right">Recovered</TableHead>
                  <TableHead className="text-right">Remaining</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(w => (
                  <TableRow key={w.id}>
                    <TableCell>
                      <div className="font-medium">{w.employee_detail?.name || '—'}</div>
                      <div className="text-xs text-gray-500">Recorded {fmtDate(w.created_datetime)}</div>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <div>{w.reason_display}</div>
                      {(w.source_reference || w.description) && (
                        <div className="text-xs text-gray-500 line-clamp-2">{[w.source_reference, w.description].filter(Boolean).join(' - ')}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{naira(w.amount)}</TableCell>
                    <TableCell className="text-right tabular-nums">{w.monthly_amount ? naira(w.monthly_amount) : 'All at once'}</TableCell>
                    <TableCell className="text-right tabular-nums">{naira(w.amount_recovered)}</TableCell>
                    <TableCell className="text-right tabular-nums font-medium">{naira(w.remaining)}</TableCell>
                    <TableCell className="whitespace-nowrap">{monthLabel(w.start_month)}</TableCell>
                    <TableCell>
                      <RecordStatus status={w.status} label={STATUS_LABELS[w.status]} />
                    </TableCell>
                    <TableCell className="text-right">
                      {w.status === 'active' && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!isHr || busyId === w.id}
                          title={hrReason || undefined}
                          onClick={() => cancel(w)}
                        >
                          {busyId === w.id ? 'Cancelling...' : 'Cancel'}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <CreateWithholdingDialog open={creating} onOpenChange={setCreating} />
    </div>
  );
}
