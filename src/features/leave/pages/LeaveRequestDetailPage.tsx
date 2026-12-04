/**
 * Leave Request detail — OrangeHRM "Leave Request Details".
 * Request info, the employee's balance, a per-day breakdown with partial
 * approve / reject / cancel, and the comment + action timeline.
 */

'use client';

import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { ArrowLeft, CalendarX2, Check, FileQuestion, History, MessageSquare, Paperclip, Send, ShieldCheck, X, XCircle } from 'lucide-react';
import { StatusPill, type PillTone } from '@/components/ui/status-pill';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { todayStr } from '../lib/leaveEngine';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DAY_LENGTH_LABEL,
  displayStatus,
  formatDays,
  getPeriodFor,
  periodLabel,
  requestDays,
  sumDays,
} from '../lib/leaveEngine';
import {
  actionableDays,
  balanceFor,
  canApprove,
  canCancel,
  canView,
  employeeName,
  getEmployee,
  leaveActions,
  leaveTypeById,
  useCurrentUser,
  serverExtras,
  useLeaveWorkflow,
  useRequestComments,
  useLeaveReady,
  useLeaveState,
  type DayAction,
} from '../store/leaveStore';
import { LeaveStatusBadge, LeaveTypeLabel, RequestStatusSummary } from '../components/LeaveStatus';
import type { LeaveDay } from '../types';
import { InfoHeading } from '@/components/ui/info-tip';
import { leaveHelp } from '@/content/fieldHelp/leave';

const fmtDate = (d: string) => format(parseISO(d), 'EEE, dd MMM yyyy');
const fmtDateTime = (iso: string) => format(parseISO(iso), 'dd MMM yyyy, HH:mm');

const ACTION_COPY: Record<DayAction, { verb: string; past: string; className: string }> = {
  approve: { verb: 'Approve', past: 'Approved', className: 'bg-green-600 hover:bg-green-700' },
  reject: { verb: 'Reject', past: 'Rejected', className: 'bg-red-600 hover:bg-red-700' },
  cancel: { verb: 'Cancel', past: 'Cancelled', className: 'bg-red-600 hover:bg-red-700' },
};

/** dates undefined = every eligible day ("… all"). */
type PendingAction = { action: DayAction; dates?: string[] };

function durationLabel(d: LeaveDay): string {
  const base = DAY_LENGTH_LABEL[d.length];
  if (d.length === 'specify_time' && d.startTime && d.endTime) return `${base} (${d.startTime}–${d.endTime})`;
  return base;
}

const ROLE_LABEL: Record<string, [string, PillTone]> = {
  md: ['Managing Director', 'purple'],
  director: ['Director', 'blue'],
  manager: ['Supervisor', 'gray'],
  supervisor: ['Supervisor', 'gray'],
  designated_approver: ['Chosen approver', 'gray'],
  hr: ['HR', 'gray'],
  executive: ['Executive', 'gray'],
};
const STEP_STATUS: Record<string, [string, PillTone]> = {
  pending: ['Waiting', 'amber'],
  approved: ['Approved', 'green'],
  rejected: ['Rejected', 'red'],
  skipped: ['Not needed', 'gray'],
  cancelled: ['Cancelled', 'gray'],
};

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="text-sm text-gray-900">{children}</dd>
    </div>
  );
}

export function LeaveRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();
  const ready = useLeaveReady();
  const state = useLeaveState();
  const user = useCurrentUser();

  const req = state.requests.find(r => r.id === id);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [actionComment, setActionComment] = useState('');
  const [newComment, setNewComment] = useState('');
  // OrangeHRM-style partial cancel: pick days to give back to the balance
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelSel, setCancelSel] = useState<Set<string>>(new Set());
  const [cancelReason, setCancelReason] = useState('');
  const [cancelBusy, setCancelBusy] = useState(false);

  const { data: serverComments = [] } = useRequestComments(req?.id);
  const { data: workflow } = useLeaveWorkflow(req?.id);
  const comments = useMemo(
    () => [...serverComments].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [serverComments]
  );

  if (!ready) return <div className="min-h-[400px]" />;

  if (!req) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Card className="p-10 text-center">
          <FileQuestion className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="font-medium text-gray-900">Leave request not found</p>
          <p className="text-sm text-gray-500 mt-1">
            This request doesn&apos;t exist, or you don&apos;t have access to it.
          </p>
        </Card>
      </div>
    );
  }

  if (!canView(user, req)) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Card className="p-10 text-center">
          <FileQuestion className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="font-medium text-gray-900">You don&apos;t have access to this leave request</p>
          <p className="text-sm text-gray-500 mt-1">
            Leave details are only visible to the employee, their supervisor and HR admins.
          </p>
        </Card>
      </div>
    );
  }

  const emp = getEmployee(req.employeeId);
  const type = leaveTypeById(state, req.leaveTypeId);
  const period = getPeriodFor(state.periodConfig, req.fromDate);
  const balance = balanceFor(state, req.employeeId, req.leaveTypeId, period);

  const userCanApprove = canApprove(user, req);
  const userCanCancel = canCancel(user, req);
  const approvable = userCanApprove ? actionableDays(req, 'approve') : [];
  const cancellable = userCanCancel ? actionableDays(req, 'cancel') : [];
  const approvableDates = new Set(approvable.map(d => d.date));
  const cancellableDates = new Set(cancellable.map(d => d.date));
  const isActionable = (d: LeaveDay) => approvableDates.has(d.date) || cancellableDates.has(d.date);
  const actionableRows = req.days.filter(isActionable);

  // Ignore stale selections (days that changed status since they were ticked).
  const selectedDates = actionableRows.filter(d => selected.has(d.date)).map(d => d.date);
  const selApprove = selectedDates.filter(d => approvableDates.has(d));
  const selCancel = selectedDates.filter(d => cancellableDates.has(d));
  const allSelected = actionableRows.length > 0 && selectedDates.length === actionableRows.length;

  const toggleDay = (date: string, on: boolean) =>
    setSelected(prev => {
      const next = new Set(prev);
      if (on) next.add(date);
      else next.delete(date);
      return next;
    });

  const openAction = (action: DayAction, dates?: string[]) => {
    setActionComment('');
    setPending({ action, dates });
  };

  const dialogDays = pending
    ? sumDays(actionableDays(req, pending.action).filter(d => !pending.dates || pending.dates.includes(d.date)))
    : 0;

  const confirmAction = async () => {
    if (!pending) return;
    if (pending.action === 'reject' && !actionComment.trim()) {
      toast.error('Give a reason for rejecting');
      return;
    }
    const n = await leaveActions.actOnDays(req.id, pending.action, user.id, { comment: actionComment });
    if (n > 0)
      toast.success(`${ACTION_COPY[pending.action].past} ${formatDays(dialogDays)} day(s) for ${employeeName(req.employeeId)}`);
    else toast.error(leaveActions.lastError || 'Nothing to update — the request may have changed');
    setSelected(new Set());
    setPending(null);
    setActionComment('');
  };

  const submitComment = async () => {
    if (!newComment.trim()) return;
    const error = await leaveActions.addComment(req.id, user.id, newComment);
    if (error) return void toast.error(error);
    setNewComment('');
    toast.success('Comment added');
  };

  const assignedBy = req.appliedById !== req.employeeId;

  // ----- cancel some days (they go back to the balance) -----
  const srv = (req as any)._server || {};
  const policy = serverExtras(req);
  const isHrUser = user.role === 'admin';
  const today = todayStr();
  const canCancelDays =
    ['pending_approval', 'approved', 'taken'].includes(srv.status) && (req.employeeId === user.id || isHrUser);
  const leaveDays = req.days.filter(d => d.days > 0 && d.status !== 'cancelled');
  const dayLocked = (d: LeaveDay) => !isHrUser && d.date < today;
  const cancelDaysTotal = leaveDays.filter(d => cancelSel.has(d.date)).reduce((a, d) => a + d.days, 0);
  const cancelledHistory: { date: string; days: string; by_name: string; at: string; reason: string }[] =
    srv.cancelledDays || [];

  const openCancelDays = () => {
    setCancelSel(new Set());
    setCancelReason('');
    setCancelOpen(true);
  };
  const confirmCancelDays = async () => {
    if (cancelSel.size === 0) return void toast.error('Tick the days to cancel');
    setCancelBusy(true);
    const { error, message } = await leaveActions.cancelDays(req.id, [...cancelSel].sort(), cancelReason.trim());
    setCancelBusy(false);
    if (error) return void toast.error(error);
    toast.success(message || 'Days cancelled');
    setCancelOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()} aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Leave Request</h1>
            <p className="text-sm text-gray-600">
              {emp?.name ?? '—'}
              {emp && ` · ${emp.jobTitle}`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canCancelDays && leaveDays.length > 0 && (
            <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={openCancelDays}>
              <CalendarX2 className="h-4 w-4 mr-1" />
              Cancel days
            </Button>
          )}
          <RequestStatusSummary request={req} />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          {/* Info */}
          <Card className="p-5">
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
              <InfoRow label="Employee">
                {emp?.name ?? '—'}
                {emp && <span className="block text-xs text-gray-500">{emp.employeeNo} · {emp.department}</span>}
              </InfoRow>
              <InfoRow label="Leave Type">
                <LeaveTypeLabel type={type} />
              </InfoRow>
              <InfoRow label="Period">
                {req.fromDate === req.toDate ? fmtDate(req.fromDate) : `${fmtDate(req.fromDate)} – ${fmtDate(req.toDate)}`}
              </InfoRow>
              <InfoRow label="Number of Days">
                <span className="tabular-nums">{formatDays(requestDays(req))}</span>
              </InfoRow>
              <InfoRow label="Approver">{employeeName(req.approverId)}</InfoRow>
              <InfoRow label="Applied On">
                {fmtDateTime(req.createdAt)}
                {assignedBy && (
                  <span className="block text-xs text-gray-500">Assigned by {employeeName(req.appliedById)}</span>
                )}
              </InfoRow>
              {req.backupPersonId && <InfoRow label="Backup Person">{employeeName(req.backupPersonId)}</InfoRow>}
              {policy.expectedDeliveryDate && (
                <InfoRow label="Expected Delivery Date">{fmtDate(policy.expectedDeliveryDate)}</InfoRow>
              )}
              {policy.childBirthDate && <InfoRow label="Date of Birth / Adoption">{fmtDate(policy.childBirthDate)}</InfoRow>}
              {policy.holidayWorkedDate && <InfoRow label="Public Holiday Worked">{fmtDate(policy.holidayWorkedDate)}</InfoRow>}
              {policy.leaveTypeCode === 'LWOP' && (
                <InfoRow label="Intends to Return">
                  {policy.returnIntentionConfirmed ? 'Confirmed in writing (5.5.4)' : 'Not confirmed'}
                </InfoRow>
              )}
              {(policy.advanceDays ?? 0) > 0 && (
                <InfoRow label="Advance Leave Days">
                  <span className="tabular-nums">{formatDays(policy.advanceDays ?? 0)}</span>
                  <span className="block text-xs text-gray-500">Not yet earned; needs the MD&apos;s approval (5.5.1)</span>
                </InfoRow>
              )}
              <div className="sm:col-span-2 lg:col-span-3">
                <InfoRow label="Reason">
                  <span className="whitespace-pre-wrap">{req.reason || '—'}</span>
                </InfoRow>
              </div>
              {req.handoverNotes && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <InfoRow label="Handover Notes">
                    <span className="whitespace-pre-wrap">{req.handoverNotes}</span>
                  </InfoRow>
                </div>
              )}
            </dl>
          </Card>

          {/* Approvals (Manual 5.5.1 / 5.5.4) */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-gray-600" />
              <h2 className="font-semibold text-gray-900">Approval steps</h2>
            </div>
            {workflow && workflow.steps.length > 0 ? (
              <ol className="space-y-2">
                {workflow.steps.map(step => {
                  const role = step.role ? ROLE_LABEL[step.role] ?? [step.role, 'gray' as PillTone] : undefined;
                  const st = STEP_STATUS[step.status] ?? [step.status, 'gray' as PillTone];
                  return (
                    <li key={step.level} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-sm text-gray-900">
                          <span className="text-gray-500 mr-1">{step.level}.</span>
                          {step.approver}
                          {role && <StatusPill className="ml-2" label={role[0]} tone={role[1]} />}
                        </p>
                        {step.comments && <p className="text-xs text-gray-500 mt-0.5">{step.comments}</p>}
                      </div>
                      <div className="text-right">
                        <StatusPill label={st[0]} tone={st[1]} />
                        {step.approvedAt && <p className="text-xs text-gray-500 mt-0.5">{fmtDateTime(step.approvedAt)}</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-gray-500">
                {srv.status === 'approved' || srv.status === 'taken'
                  ? 'Recorded without an approval chain (assigned by HR, or approved before approval steps were kept).'
                  : 'The approval steps appear once the request is submitted.'}
              </p>
            )}
            {policy.leaveTypeCode === 'LWOP' && !workflow?.steps.some(s => s.role === 'director') && (
              <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Leave without pay needs approval from the employee&apos;s Director and the Managing Director (5.5.4).
              </p>
            )}
            {policy.requiresMdApproval && policy.leaveTypeCode !== 'LWOP' && !workflow?.steps.some(s => s.role === 'md') && (
              <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-800">
                This request also needs the Managing Director&apos;s approval: leave taken before it is earned (5.5.1).
              </p>
            )}
          </Card>

          {/* Documents */}
          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2">
              <Paperclip className="h-4 w-4 text-gray-600" />
              <h2 className="font-semibold text-gray-900">Supporting documents</h2>
            </div>
            {policy.documents && policy.documents.length > 0 ? (
              <ul className="space-y-1 text-sm">
                {policy.documents.map(d => (
                  <li key={d.id}>
                    {d.url ? (
                      <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline">
                        {d.fileName}
                      </a>
                    ) : (
                      d.fileName
                    )}
                    {d.description && d.description !== d.fileName && (
                      <span className="text-xs text-gray-500"> · {d.description}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">No documents attached.</p>
            )}
          </Card>

          {/* Balance */}
          <Card className="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h2 className="font-semibold text-gray-900">
                {emp?.name.split(' ')[0] ?? 'Employee'}&apos;s {type?.name ?? 'leave'} balance
              </h2>
              <span className="text-xs text-gray-500">Leave period {periodLabel(period)}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(
                [
                  ['Entitled', balance.entitled, 'text-gray-900'],
                  ['Pending', balance.pending, 'text-amber-600'],
                  ['Scheduled', balance.scheduled, 'text-blue-600'],
                  ['Taken', balance.taken, 'text-green-600'],
                  ['Available', balance.available, balance.available < 0 ? 'text-red-600' : 'text-gray-900'],
                ] as const
              ).map(([label, value, cls]) => (
                <div key={label} className="rounded-md border bg-gray-50/60 px-3 py-2">
                  <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
                  <p className={`text-lg font-semibold tabular-nums ${cls}`}>{formatDays(value)}</p>
                </div>
              ))}
            </div>
          </Card>

          {(cancelledHistory.length > 0 || srv.splitFrom) && (
            <Card className="p-4 space-y-2">
              <h2 className="text-sm font-semibold text-gray-900">Cancelled days</h2>
              {srv.splitFrom && (
                <p className="text-xs text-gray-600">
                  These days were split from an earlier leave request after some of its days were cancelled.
                </p>
              )}
              {cancelledHistory.length > 0 && (
                <ul className="divide-y text-sm">
                  {cancelledHistory.map(c => (
                    <li key={`${c.date}-${c.at}`} className="flex flex-wrap justify-between gap-2 py-1.5">
                      <span>
                        {fmtDate(c.date)} <span className="text-gray-500">· {formatDays(Number(c.days))} day(s) returned</span>
                      </span>
                      <span className="text-xs text-gray-500">
                        by {c.by_name} on {fmtDateTime(c.at)}
                        {c.reason ? ` — ${c.reason}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {/* Per-day details */}
          <Card className="p-0 overflow-hidden">
            <div className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3">
              <div>
                <InfoHeading as="h2" className="font-semibold text-gray-900" info={leaveHelp.leaveDetails}>Leave Details</InfoHeading>
                {actionableRows.length > 0 && (
                  <p className="text-xs text-gray-500">Approving, rejecting or cancelling applies to the whole request.</p>
                )}
              </div>
              {actionableRows.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedDates.length > 0 ? (
                    <>
                      {userCanApprove && (
                        <>
                          <Button
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                            disabled={selApprove.length === 0}
                            onClick={() => openAction('approve', selApprove)}
                          >
                            <Check className="h-4 w-4 mr-1" />
                            Approve selected ({selApprove.length})
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                            disabled={selApprove.length === 0}
                            onClick={() => openAction('reject', selApprove)}
                          >
                            <X className="h-4 w-4 mr-1" />
                            Reject selected ({selApprove.length})
                          </Button>
                        </>
                      )}
                      {userCanCancel && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          disabled={selCancel.length === 0}
                          onClick={() => openAction('cancel', selCancel)}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Cancel selected ({selCancel.length})
                        </Button>
                      )}
                    </>
                  ) : (
                    <>
                      {approvable.length > 0 && (
                        <>
                          <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => openAction('approve')}>
                            <Check className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                            onClick={() => openAction('reject')}
                          >
                            <X className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </>
                      )}
                      {cancellable.length > 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => openAction('cancel')}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Cancel leave
                        </Button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-600">
                  <tr>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Duration</th>
                    <th className="px-4 py-3 font-medium text-right">Days</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {req.days.map(d => {
                    const zero = d.days <= 0;
                    const actionable = isActionable(d);
                    return (
                      <tr key={d.date} className={zero ? 'bg-gray-50/60 text-gray-400' : 'hover:bg-gray-50'}>
                        <td className={`px-4 py-2.5 whitespace-nowrap ${zero ? '' : 'font-medium text-gray-900'}`}>
                          {fmtDate(d.date)}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          {zero ? '—' : durationLabel(d)}
                          {!zero && d.note && <span className="block text-xs text-gray-500">{d.note}</span>}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{formatDays(d.days)}</td>
                        <td className="px-4 py-2.5">
                          {zero ? (
                            <span className="text-xs italic">{d.note ?? DAY_LENGTH_LABEL[d.length]}</span>
                          ) : (
                            <LeaveStatusBadge status={displayStatus(d)} />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t bg-gray-50 text-sm">
                  <tr>
                    <td />
                    <td className="px-4 py-2.5 font-medium text-gray-700" colSpan={2}>
                      Total
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatDays(requestDays(req))}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
        </div>

        {/* Comments */}
        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-gray-500" />
            <InfoHeading as="h2" className="font-semibold text-gray-900" info={leaveHelp.comments}>Comments &amp; History</InfoHeading>
            <span className="text-xs text-gray-500 tabular-nums">({comments.length})</span>
          </div>
          <div className="p-4 space-y-4 max-h-[520px] overflow-y-auto">
            {comments.length === 0 && <p className="text-sm text-gray-500 text-center py-4">No comments yet</p>}
            {comments.map(c =>
              c.kind === 'action' ? (
                <div key={c.id} className="flex gap-2 text-sm">
                  <History className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-gray-700">
                      <span className="font-medium text-gray-900">{c.authorName}</span> · {c.text}
                    </p>
                    <p className="text-xs text-gray-400" title={fmtDateTime(c.createdAt)}>
                      {formatDistanceToNow(parseISO(c.createdAt), { addSuffix: true })} · {fmtDateTime(c.createdAt)}
                    </p>
                  </div>
                </div>
              ) : (
                <div key={c.id} className="rounded-lg border bg-white p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                    <span className="text-sm font-medium text-gray-900">{c.authorName}</span>
                    <span className="text-xs text-gray-400" title={fmtDateTime(c.createdAt)}>
                      {formatDistanceToNow(parseISO(c.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">{c.text}</p>
                </div>
              )
            )}
          </div>
          <div className="border-t p-4 space-y-2">
            <Label htmlFor="lr-comment" className="sr-only">
              Add a comment
            </Label>
            <Textarea
              id="lr-comment"
              value={newComment}
              onChange={e => setNewComment(e.target.value)}
              placeholder="Add a comment…"
              rows={3}
              onKeyDown={e => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submitComment();
              }}
            />
            <div className="flex justify-end">
              <Button size="sm" onClick={submitComment} disabled={!newComment.trim()}>
                <Send className="h-4 w-4 mr-2" />
                Add Comment
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Confirm action */}
      <AlertDialog open={!!pending} onOpenChange={o => !o && setPending(null)}>
        <AlertDialogContent>
          {pending && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {ACTION_COPY[pending.action].verb} {pending.dates ? 'selected days' : pending.action === 'cancel' ? 'leave' : 'all days'}?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {ACTION_COPY[pending.action].verb} {formatDays(dialogDays)} day(s) of {type?.name ?? 'leave'} for{' '}
                  {employeeName(req.employeeId)}
                  {pending.dates && pending.dates.length <= 5
                    ? ` (${pending.dates.map(d => format(parseISO(d), 'EEE dd MMM')).join(', ')})`
                    : ''}
                  .{pending.action === 'cancel' && ' Days already taken are not affected.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="space-y-1.5">
                <Label htmlFor="lr-action-comment">
                  Comment {pending.action === 'reject' ? '(recommended — tell the employee why)' : '(optional)'}
                </Label>
                <Textarea
                  id="lr-action-comment"
                  value={actionComment}
                  onChange={e => setActionComment(e.target.value)}
                  rows={3}
                />
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel>Back</AlertDialogCancel>
                <AlertDialogAction className={ACTION_COPY[pending.action].className} onClick={confirmAction}>
                  {pending.action === 'cancel' ? 'Cancel leave' : ACTION_COPY[pending.action].verb}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={cancelOpen} onOpenChange={o => !cancelBusy && setCancelOpen(o)}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Cancel days</DialogTitle>
            <DialogDescription>
              Tick the days you are not taking. They go back to the leave balance.
              {!isHrUser && ' Days before today can only be changed by HR.'}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[320px] overflow-y-auto divide-y border rounded-lg">
            {leaveDays.map(d => {
              const locked = dayLocked(d);
              return (
                <label
                  key={d.date}
                  className={`flex items-center justify-between gap-3 px-3 py-2 text-sm ${locked ? 'opacity-50' : 'cursor-pointer'}`}
                >
                  <span className="flex items-center gap-2">
                    <Checkbox
                      checked={cancelSel.has(d.date)}
                      disabled={locked}
                      onCheckedChange={v =>
                        setCancelSel(prev => {
                          const next = new Set(prev);
                          v ? next.add(d.date) : next.delete(d.date);
                          return next;
                        })
                      }
                      aria-label={fmtDate(d.date)}
                    />
                    {fmtDate(d.date)}
                    {d.date === today && <span className="text-xs text-blue-600">today</span>}
                  </span>
                  <span className="text-xs text-gray-500">{locked ? 'taken' : `${formatDays(d.days)} day`}</span>
                </label>
              );
            })}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cancel-days-reason">Reason (optional)</Label>
            <Textarea
              id="cancel-days-reason"
              rows={2}
              value={cancelReason}
              onChange={e => setCancelReason(e.target.value)}
              placeholder="e.g. Resumed work early"
            />
          </div>
          <p className="text-sm text-gray-700">
            {cancelSel.size === 0
              ? 'No days selected.'
              : `${formatDays(cancelDaysTotal)} day(s) will go back to ${emp?.name ?? 'the'}'s balance.`}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)} disabled={cancelBusy}>
              Back
            </Button>
            <Button className="bg-red-600 hover:bg-red-700" onClick={confirmCancelDays} disabled={cancelBusy || cancelSel.size === 0}>
              {cancelBusy ? 'Cancelling…' : 'Cancel selected days'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
