'use client';

import { useState } from 'react';
import { ClipboardCheck, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { StatusPill } from '@/components/ui/status-pill';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  POLICY,
  PROBATION_OUTCOMES,
  PROBATION_STATUS_LABELS,
  clean,
  post,
  useEmployeeOptions,
  useMe,
  useProbationAssessments,
  useProbationDue,
  useRecordsRefresh,
  type ProbationAssessment,
} from './api';
import { DecisionDialog, EmptyRow, ErrorBox, Field, InfoBox, PageHeader, Picker, RecordStatus, StatusTabs, fmtDate } from './shared';

const today = () => new Date().toISOString().slice(0, 10);
const { PROBATION_EXTENSION_MIN_DAYS: EXT_MIN, PROBATION_EXTENSION_MAX_DAYS: EXT_MAX } = POLICY;

function RecordOutcomeDialog({
  open,
  onOpenChange,
  employeeId,
  employeeName,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  employeeId?: string;
  employeeName?: string;
}) {
  const [employee, setEmployee] = useState(employeeId || '');
  const [outcome, setOutcome] = useState<ProbationAssessment['outcome'] | ''>('');
  const [extensionDays, setExtensionDays] = useState('');
  const [comments, setComments] = useState('');
  const [assessedOn, setAssessedOn] = useState(today());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const employees = useEmployeeOptions(open && !employeeId);
  const refresh = useRecordsRefresh();
  const chosen = employeeId || employee;

  const close = (v: boolean) => {
    if (!v) {
      setEmployee('');
      setOutcome('');
      setExtensionDays('');
      setComments('');
      setAssessedOn(today());
      setError('');
    }
    onOpenChange(v);
  };

  const submit = async () => {
    if (!chosen) return setError('Choose the employee.');
    if (!outcome) return setError('Choose the outcome of the probation.');
    if (outcome === 'extend') {
      const n = Number(extensionDays);
      if (!(n >= EXT_MIN && n <= EXT_MAX)) return setError(`Probation can be extended by ${EXT_MIN} to ${EXT_MAX} days (5.6.1.1).`);
    }
    setBusy(true);
    setError('');
    try {
      const saved = await post<ProbationAssessment>(
        'hr/probation-assessments/',
        clean({
          employee: chosen,
          outcome,
          extension_days: outcome === 'extend' ? Number(extensionDays) : undefined,
          comments,
          assessed_on: assessedOn,
        }),
        'The assessment could not be saved.'
      );
      toast.success(
        saved?.status === 'pending_md'
          ? 'Assessment saved. It now goes to the Managing Director.'
          : 'Assessment saved. The employee is confirmed.'
      );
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
          <DialogTitle>Record probation outcome</DialogTitle>
          <DialogDescription>
            The supervisor (or HR) records the outcome within two weeks after probation ends (Manual 5.6.1.1).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Field label="Employee" required htmlFor="pa-employee">
            {employeeId ? (
              <div className="text-sm font-medium text-gray-900 py-2">{employeeName}</div>
            ) : (
              <Picker id="pa-employee" value={employee} onChange={setEmployee} options={employees.data || []} loading={employees.isLoading} placeholder="Choose employee" />
            )}
          </Field>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">
              Outcome <span className="text-red-600">*</span>
            </legend>
            {PROBATION_OUTCOMES.map(([v, label]) => (
              <label key={v} className="flex items-start gap-2 rounded-md border p-3 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                <input type="radio" name="pa-outcome" className="mt-1" checked={outcome === v} onChange={() => setOutcome(v)} />
                <span>
                  <span className="font-medium text-sm">{label}</span>
                  <span className="block text-xs text-gray-500">
                    {v === 'pass' && 'Confirms the employee straight away.'}
                    {v === 'extend' && `Extends probation by ${EXT_MIN} to ${EXT_MAX} days. Needs the Managing Director's approval.`}
                    {v === 'terminate' && "Employment is not confirmed. Needs the Managing Director's approval."}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          {outcome === 'extend' && (
            <Field label="Extension (days)" required htmlFor="pa-ext" help={`Between ${EXT_MIN} and ${EXT_MAX} days (5.6.1.1).`}>
              <Input id="pa-ext" type="number" min={EXT_MIN} max={EXT_MAX} value={extensionDays} onChange={e => setExtensionDays(e.target.value)} />
            </Field>
          )}
          {(outcome === 'extend' || outcome === 'terminate') && (
            <InfoBox tone="amber">
              This outcome only takes effect once the Managing Director approves it (5.6.1.1). Until then the employee stays
              on probation.
            </InfoBox>
          )}
          <Field label="Assessment date" htmlFor="pa-date">
            <Input id="pa-date" type="date" value={assessedOn} onChange={e => setAssessedOn(e.target.value)} />
          </Field>
          <Field label="Supervisor's comments" htmlFor="pa-comments">
            <Textarea id="pa-comments" rows={3} value={comments} onChange={e => setComments(e.target.value)} />
          </Field>
          <ErrorBox message={error} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? 'Saving...' : 'Save outcome'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const STATUS_FILTERS: [string, string][] = [
  ['pending_md', 'Waiting for MD'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
  ['', 'All'],
];

export default function ProbationAssessmentsPage() {
  const me = useMe();
  const isHr = !!me.data?.isHr;
  const isMd = !!me.data?.isMd;
  const [withinDays, setWithinDays] = useState('30');
  const [status, setStatus] = useState('');
  const [recording, setRecording] = useState<{ id?: string; name?: string } | null>(null);
  const [deciding, setDeciding] = useState<{ a: ProbationAssessment; decision: 'approve' | 'reject' } | null>(null);
  const refresh = useRecordsRefresh();
  const due = useProbationDue(Number(withinDays), isHr);
  const list = useProbationAssessments(status ? { status } : {});
  const mdReason = me.isLoading ? 'Checking your access...' : isMd ? '' : 'Only the Managing Director can decide extensions and terminations.';

  const decide = async (comment: string) => {
    if (!deciding) return;
    await post(
      `hr/probation-assessments/${deciding.a.id}/md-decision/`,
      { decision: deciding.decision, comment },
      'The decision could not be saved.'
    );
    toast.success(deciding.decision === 'approve' ? 'Approved and applied to the staff record' : 'Rejected');
    await refresh();
  };

  return (
    <div className="space-y-8">
      <PageHeader
        icon={<ClipboardCheck className="h-6 w-6 text-blue-600" />}
        title="Probation Assessments"
        description={`New staff serve a 3-month probation. The supervisor assesses them within ${POLICY.PROBATION_ASSESSMENT_DUE_DAYS} days after it ends: pass, extend by ${EXT_MIN} to ${EXT_MAX} days, or terminate. Extensions and terminations need the Managing Director (Manual 5.6.1.1).`}
        actions={
          <Button onClick={() => setRecording({})}>
            <Plus className="h-4 w-4" /> Record outcome
          </Button>
        }
      />

      {isHr && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Assessments due</h2>
              <p className="text-sm text-gray-500">Staff on probation whose probation ends within the period, soonest first.</p>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-600">Probation ending within</span>
              <Select value={withinDays} onValueChange={setWithinDays}>
                <SelectTrigger className="w-[120px]" aria-label="Probation ending within">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['14', '30', '60', '90'].map(d => (
                    <SelectItem key={d} value={d}>
                      {d} days
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Card className="p-0 overflow-hidden">
            {due.isLoading ? (
              <EmptyRow>Loading...</EmptyRow>
            ) : due.error ? (
              <div className="p-4">
                <ErrorBox message="The list of assessments due could not be loaded." />
              </div>
            ) : !due.data?.length ? (
              <EmptyRow>No probation assessments are due in this period.</EmptyRow>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Date of hire</TableHead>
                      <TableHead>Probation ends</TableHead>
                      <TableHead>Assessment due by</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {due.data.map(d => (
                      <TableRow key={d.employee.id}>
                        <TableCell className="font-medium">{d.employee.name}</TableCell>
                        <TableCell>{fmtDate(d.date_of_hire)}</TableCell>
                        <TableCell>{fmtDate(d.probation_end_date)}</TableCell>
                        <TableCell>
                          <span className={d.overdue ? 'text-red-700 font-medium' : ''}>{fmtDate(d.assessment_due_date)}</span>
                        </TableCell>
                        <TableCell className="space-x-1">
                          <StatusPill label={PROBATION_STATUS_LABELS[d.probation_status] || d.probation_status} tone={d.probation_status === 'extended' ? 'purple' : 'blue'} />
                          {d.overdue && <StatusPill label="Overdue" tone="red" />}
                          {d.pending_md && <StatusPill label="Waiting for MD" tone="amber" />}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={d.pending_md}
                            title={d.pending_md ? 'An outcome is already waiting for the Managing Director.' : undefined}
                            onClick={() => setRecording({ id: d.employee.id, name: d.employee.name })}
                          >
                            Record outcome
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Recorded assessments</h2>
            <p className="text-sm text-gray-500">
              {isHr || isMd ? 'All recorded outcomes.' : 'Outcomes for your team and yourself.'}
            </p>
          </div>
          <StatusTabs value={status} onChange={setStatus} options={STATUS_FILTERS} />
        </div>
        <Card className="p-0 overflow-hidden">
          {list.isLoading ? (
            <EmptyRow>Loading...</EmptyRow>
          ) : list.error ? (
            <div className="p-4">
              <ErrorBox message="The assessments could not be loaded." />
            </div>
          ) : !list.data?.length ? (
            <EmptyRow>No assessments match.</EmptyRow>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead>Probation ended</TableHead>
                    <TableHead>Assessed</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.data.map(a => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{a.employee_detail?.name || '—'}</TableCell>
                      <TableCell className="max-w-xs">
                        <div>
                          {a.outcome_display}
                          {a.outcome === 'extend' && a.extension_days ? ` by ${a.extension_days} days` : ''}
                        </div>
                        {a.comments && <div className="text-xs text-gray-500 line-clamp-2">{a.comments}</div>}
                      </TableCell>
                      <TableCell>{fmtDate(a.probation_end_date)}</TableCell>
                      <TableCell>
                        <div>{fmtDate(a.assessed_on)}</div>
                        <div className="text-xs text-gray-500">
                          {a.assessed_by_detail?.name}
                          {a.is_late && <span className="text-red-700"> - late (due {fmtDate(a.due_date)})</span>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <RecordStatus status={a.status} label={a.status_display} />
                        {a.md_comment && <div className="text-xs text-gray-500 mt-1 max-w-[14rem]">MD: {a.md_comment}</div>}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {a.status === 'pending_md' && (
                          <div className="inline-flex gap-2">
                            <Button size="sm" disabled={!isMd} title={mdReason || undefined} onClick={() => setDeciding({ a, decision: 'approve' })}>
                              Approve
                            </Button>
                            <Button size="sm" variant="outline" disabled={!isMd} title={mdReason || undefined} onClick={() => setDeciding({ a, decision: 'reject' })}>
                              Reject
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!isMd && list.data.some(a => a.status === 'pending_md') && (
                <p className="px-4 py-2 text-xs text-gray-500 border-t">{mdReason}</p>
              )}
            </div>
          )}
        </Card>
      </section>

      <RecordOutcomeDialog
        key={recording?.id || 'new'}
        open={recording !== null}
        onOpenChange={v => !v && setRecording(null)}
        employeeId={recording?.id}
        employeeName={recording?.name}
      />
      <DecisionDialog
        open={deciding !== null}
        onOpenChange={v => !v && setDeciding(null)}
        decision={deciding?.decision || 'approve'}
        title={
          deciding
            ? `${deciding.decision === 'approve' ? 'Approve' : 'Reject'}: ${deciding.a.outcome_display.toLowerCase()} for ${deciding.a.employee_detail?.name || 'employee'}`
            : ''
        }
        description={
          deciding?.decision === 'approve'
            ? deciding.a.outcome === 'extend'
              ? `Probation is extended by ${deciding.a.extension_days} days and a Personnel Action Report is written.`
              : 'The employee is recorded as not confirmed and a Personnel Action Report is written.'
            : 'The outcome is not applied; the employee stays on probation.'
        }
        onConfirm={decide}
      />
    </div>
  );
}
