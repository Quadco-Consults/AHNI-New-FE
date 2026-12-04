'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { HrRoutes } from '@/constants/RouterConstants';
import { post, useMe, usePersonnelAction, useRecordsRefresh, type PersonnelActionReport } from './api';
import { DecisionDialog, EmptyRow, ErrorBox, GuardedButton, PageHeader, RecordStatus, fmtDate, fmtDateTime } from './shared';

const SOURCE_LABELS: Record<string, string> = {
  CompensationSpread: 'Compensation spread',
  ActingAppointment: 'Acting appointment',
  StaffTransfer: 'Staff transfer',
  ProbationAssessment: 'Probation assessment',
};

const show = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : String(v));

/** Why the signed-in user can't decide, or '' when they can. */
function blockReason(par: PersonnelActionReport, me?: { userId: string; isHr: boolean; isMd: boolean; isSuperuser: boolean }) {
  if (par.approval_status !== 'pending') return `Already ${par.approval_status_display.toLowerCase()}.`;
  if (!me) return 'Checking your access...';
  if (!(me.isHr || me.isMd)) return 'Only HR or the Managing Director can approve a Personnel Action Report.';
  if (par.created_by_detail?.id && par.created_by_detail.id === me.userId && !me.isSuperuser)
    return "You made this change, so someone else must approve it (5.3.2).";
  return '';
}

export default function PersonnelActionDetailPage({ id }: { id: string }) {
  const { data: par, isLoading, error } = usePersonnelAction(id);
  const me = useMe();
  const refresh = useRecordsRefresh();
  const [decision, setDecision] = useState<'approve' | 'reject' | null>(null);

  const back = (
    <Link href={HrRoutes.PERSONNEL_ACTIONS} className="inline-flex items-center gap-1 text-sm text-blue-700 hover:underline">
      <ArrowLeft className="h-4 w-4" /> All reports
    </Link>
  );

  if (isLoading) return <EmptyRow>Loading report...</EmptyRow>;
  if (error || !par)
    return (
      <div className="space-y-4">
        {back}
        <ErrorBox message="This report could not be loaded. It may not exist, or you may not have access to it." />
      </div>
    );

  const reason = blockReason(par, me.data);
  const decide = async (comment: string) => {
    await post(`hr/personnel-actions/${par.id}/decide/`, { decision, comment }, 'The decision could not be saved.');
    toast.success(decision === 'approve' ? 'Report approved' : 'Report rejected');
    await refresh();
  };

  return (
    <div className="space-y-6">
      {back}
      <PageHeader
        icon={<FileText className="h-6 w-6 text-blue-600" />}
        title={`Personnel Action Report ${par.par_number || ''}`.trim()}
        description={par.summary || par.action_type_display}
        actions={
          <>
            <RecordStatus status={par.approval_status} label={par.approval_status_display} />
            <GuardedButton reason={reason} onClick={() => setDecision('approve')}>
              Approve
            </GuardedButton>
            <Button variant="outline" disabled={!!reason} title={reason || undefined} onClick={() => setDecision('reject')}>
              Reject
            </Button>
          </>
        }
      />

      <Card className="p-5">
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-sm">
          <div>
            <dt className="text-gray-500">Employee</dt>
            <dd className="font-medium text-gray-900">
              {par.employee_detail?.name || par.employee_name || '—'}
              {par.employee_detail?.serial_id_code && (
                <span className="text-gray-500 font-normal"> ({par.employee_detail.serial_id_code})</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Action</dt>
            <dd className="font-medium text-gray-900">{par.action_type_display}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Effective date</dt>
            <dd className="font-medium text-gray-900">{fmtDate(par.effective_date)}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Changed by</dt>
            <dd className="text-gray-900">
              {par.created_by_detail?.name || '—'} <span className="text-gray-500">on {fmtDateTime(par.created_datetime)}</span>
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Source</dt>
            <dd className="text-gray-900">{SOURCE_LABELS[par.source_model] || par.source_model || '—'}</dd>
          </div>
          {par.approval_status !== 'pending' && (
            <div>
              <dt className="text-gray-500">{par.approval_status === 'approved' ? 'Approved by' : 'Rejected by'}</dt>
              <dd className="text-gray-900">
                {par.approved_by_detail?.name || '—'} <span className="text-gray-500">on {fmtDateTime(par.approved_at)}</span>
                {par.approval_comment && <div className="text-gray-700 mt-1">&ldquo;{par.approval_comment}&rdquo;</div>}
              </dd>
            </div>
          )}
        </dl>
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="px-5 py-3 border-b">
          <h2 className="font-semibold text-gray-900">What changed</h2>
          <p className="text-xs text-gray-500">Old and new values recorded when the change was made.</p>
        </div>
        {par.changes?.length ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Old value</TableHead>
                  <TableHead>New value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {par.changes.map((c, i) => (
                  <TableRow key={`${c.field}-${i}`}>
                    <TableCell className="font-medium">{c.label || c.field}</TableCell>
                    <TableCell className="text-gray-600 line-through decoration-gray-300">{show(c.old)}</TableCell>
                    <TableCell className="text-gray-900 font-medium">{show(c.new)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <EmptyRow>No field changes were recorded for this report.</EmptyRow>
        )}
      </Card>

      {par.approval_status === 'pending' && (
        <p className="text-xs text-gray-500">
          Payroll flags employees with unapproved compensation changes until this report is approved (5.3.2).
        </p>
      )}

      <DecisionDialog
        open={decision !== null}
        onOpenChange={v => !v && setDecision(null)}
        decision={decision || 'approve'}
        commentRequired={decision === 'reject'}
        title={decision === 'reject' ? 'Reject this change' : 'Approve this change'}
        description={
          decision === 'reject'
            ? 'Say why the change is rejected. The person who made it will see your reason.'
            : 'Approving confirms the change for payroll.'
        }
        onConfirm={decide}
      />
    </div>
  );
}
