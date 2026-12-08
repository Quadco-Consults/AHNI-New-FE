/**
 * Timesheet Detail / Create Page
 *
 * Real timesheets (server: hr/time-sheet/time-sheet/). Follows AHNi's timesheet flow:
 *  - "Create Timesheet" opens an empty entry table for the CURRENT week.
 *    If the employee already has a timesheet for this week they are redirected to it.
 *  - Rows: Project | Activity Type (From Workplan / Custom) | Activity | Date | Hours | Description
 *  - Add Entry / Clear All / Save. The first Save creates the timesheet.
 *  - Approval Workflow: optional approver, Submit for Approval (must be saved first),
 *    Resubmit after rejection. Submitted / approved timesheets are read-only.
 */

'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCircle, Plus, Save, Send, XCircle } from 'lucide-react';
import { addDays, format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { WeekNavigator } from '../../shared/components/WeekNavigator';
import { TimesheetEntriesTable, type EntryErrors } from '../components/TimesheetEntriesTable';
import { WeeklySummary } from '../components/WeeklySummary';
import { ApprovalHistoryTimeline } from '../../approvals/components/ApprovalHistoryTimeline';
import { formatTimesheetPeriod, getCurrentWeekRange } from '../../shared/utils/timesheetUtils';
import {
  apiError,
  useApproveTimesheets,
  useApproverOptions,
  useMe,
  useRejectTimesheets,
  useSaveTimesheet,
  useSubmitTimesheet,
  useTimesheetDetail,
  useTimesheetList,
  weekendDates,
} from '../../shared/api/timesheets';
import AxiosWithToken from '@/constants/api_management/MyHttpHelperWithToken';
import type { BlockedDate, TimeEntry } from '../../shared/types';
import { toast } from 'sonner';
import { FieldLabel, InfoHeading } from '@/components/ui/info-tip';
import { timesheetHelp } from '@/content/fieldHelp/timesheet';

const LIST_PATH = '/dashboard/time-management';
const DEFAULT_APPROVER = '__default__';

// ---------------------------------------------------------------------------
// Validation (same rules as the old timesheet, plus period / blocked-day checks)
// ---------------------------------------------------------------------------
function validateEntries(
  rows: TimeEntry[],
  periodStart: string,
  periodEnd: string,
  blockedDates: BlockedDate[]
): { errors: EntryErrors; first?: string } {
  const errors: EntryErrors = {};
  const blocked = new Map(blockedDates.map(b => [b.date, b.reason]));
  let first: string | undefined;
  const flag = (row: TimeEntry, index: number, field: keyof EntryErrors[string], msg: string) => {
    errors[row.id] = { ...errors[row.id], [field]: msg };
    first ??= `Entry ${index + 1}: ${msg}`;
  };

  rows.forEach((row, i) => {
    if (!row.projectId) flag(row, i, 'project', 'Please select a project');
    if (row.activityType === 'custom') {
      if (!row.customActivity?.trim()) flag(row, i, 'activity', 'Type the custom activity');
    } else if (!row.activityId) {
      flag(row, i, 'activity', row.projectId ? 'Select an activity (or “Custom activity…”)' : 'Select a project first');
    }
    if (!row.date) flag(row, i, 'date', 'Please select a date');
    else if (row.date < periodStart || row.date > periodEnd) flag(row, i, 'date', 'Date is outside this timesheet period');
    else if (blocked.has(row.date)) flag(row, i, 'date', `${blocked.get(row.date)} — not a working day`);
    if (!row.duration || row.duration <= 0) flag(row, i, 'hours', 'Enter hours > 0');
    else if (row.duration > 24) flag(row, i, 'hours', 'Max 24 hours');
  });

  // A single day can't add up to more than 24h
  const byDay = new Map<string, number>();
  rows.forEach(r => r.date && byDay.set(r.date, (byDay.get(r.date) || 0) + (r.duration || 0)));
  rows.forEach((row, i) => {
    if (row.date && (byDay.get(row.date) || 0) > 24 && !errors[row.id]?.hours) {
      flag(row, i, 'hours', `Total for ${format(parseISO(row.date), 'EEE d MMM')} exceeds 24h`);
    }
  });

  return { errors, first };
}

function newEntry(periodStart: string, periodEnd: string, blockedDates: BlockedDate[]): TimeEntry {
  const blocked = new Set(blockedDates.map(b => b.date));
  const today = format(new Date(), 'yyyy-MM-dd');
  let date = today >= periodStart && today <= periodEnd && !blocked.has(today) ? today : '';
  if (!date) {
    for (let d = parseISO(periodStart); format(d, 'yyyy-MM-dd') <= periodEnd; d = addDays(d, 1)) {
      const s = format(d, 'yyyy-MM-dd');
      if (!blocked.has(s)) {
        date = s;
        break;
      }
    }
  }
  return {
    id: `new-${Date.now()}`,
    timesheetId: '',
    projectId: '',
    activityType: 'project', // pick from the project's configured activities
    activityId: '',
    date,
    duration: undefined,
    comment: '',
  };
}

// ---------------------------------------------------------------------------

export function TimesheetDetailPage() {
  const router = useRouter();
  const params = useParams();
  const routeId = (Array.isArray(params?.id) ? params?.id[0] : params?.id) as string | undefined;
  const isCreate = routeId === 'create';

  const { data: me } = useMe();
  const { data: stored, isLoading: storedLoading, isError: storedError } = useTimesheetDetail(
    isCreate ? undefined : routeId
  );
  const { data: approvers = [] } = useApproverOptions();
  const save = useSaveTimesheet();
  const submit = useSubmitTimesheet();
  const approve = useApproveTimesheets();
  const reject = useRejectTimesheets();

  // Period / employee for create mode = signed-in user, current week
  const thisWeek = useMemo(() => getCurrentWeekRange(), []);
  const { data: thisWeekExisting = [], isFetched: weekChecked } = useTimesheetList({
    employee: me?.id,
    start_date: thisWeek.start,
    enabled: isCreate && !!me?.id,
  });
  const periodStart = stored?.startDate ?? thisWeek.start;
  const periodEnd = stored?.endDate ?? thisWeek.end;
  const blockedDates = useMemo(
    () => stored?.blockedDates ?? weekendDates(thisWeek.start, thisWeek.end),
    [stored?.blockedDates, thisWeek]
  );
  const employeeId = stored?.employeeId ?? me?.id ?? '';
  const employeeName = stored?.employeeName ?? me?.name;
  const status = stored?.status ?? 'draft';
  const isOwner = !!me && employeeId === me.id;
  const canEdit = (status === 'draft' || status === 'rejected') && (isCreate || isOwner);
  // Approve / reject: the chosen approver, or HR / admins (never on your own timesheet)
  const canDecide = !!stored && !isOwner && (stored.approverId === me?.id || !!me?.isAdmin);

  // Editable rows (unsaved until "Save")
  const [rows, setRows] = useState<TimeEntry[]>([]);
  const [showErrors, setShowErrors] = useState(false);
  const [approverId, setApproverId] = useState(DEFAULT_APPROVER);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  // "Submit" on an unsaved timesheet saves it first, then asks to confirm (it said "save first")
  const searchParams = useSearchParams();
  const submitAfterSave = searchParams?.get('submit') === '1';
  // arrived from "Submit" on a new timesheet: ask to confirm once it has loaded
  useEffect(() => {
    if (submitAfterSave && stored && stored.status === 'draft') {
      setShowSubmitDialog(true);
      router.replace(`${LIST_PATH}/${stored.id}`);
    }
  }, [submitAfterSave, stored?.id, stored?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionComment, setRejectionComment] = useState('');

  // Load rows whenever the saved timesheet changes
  useEffect(() => {
    if (stored) setRows(stored.entries);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stored?.id, stored?.updatedAt]);

  // Create mode: one timesheet per employee per week — redirect if it already exists
  useEffect(() => {
    if (!isCreate || !weekChecked) return;
    const existing = thisWeekExisting[0];
    if (existing) {
      toast.info('A timesheet already exists for this week. Opening it…');
      router.replace(`${LIST_PATH}/${existing.id}`);
    }
  }, [isCreate, weekChecked, thisWeekExisting, router]);

  const isDirty = useMemo(
    () => JSON.stringify(rows) !== JSON.stringify(stored?.entries ?? []),
    [rows, stored?.entries]
  );

  // Warn before leaving the page with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const { errors, first: firstError } = useMemo(
    () => validateEntries(rows, periodStart, periodEnd, blockedDates),
    [rows, periodStart, periodEnd, blockedDates]
  );

  const totalHours = rows.reduce((s, r) => s + (r.duration || 0), 0);

  // ----- loading / not found -----
  if (!isCreate && storedLoading) {
    return <div className="min-h-[400px]" aria-busy="true" />;
  }
  if (!isCreate && (storedError || !stored)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <p className="text-lg font-medium text-gray-900 mb-1">Timesheet not found</p>
        <p className="text-sm text-gray-600 mb-4">
          This timesheet doesn&apos;t exist or you don&apos;t have access to it.
        </p>
        <Button onClick={() => router.push(LIST_PATH)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Timesheets
        </Button>
      </div>
    );
  }

  // ----- actions -----
  const handleAddEntry = () => {
    setRows(prev => [...prev, newEntry(periodStart, periodEnd, blockedDates)]);
  };

  const handleSave = async (thenSubmit = false): Promise<boolean> => {
    if (rows.length === 0) {
      toast.error('Please add at least one timesheet entry');
      return false;
    }
    if (firstError) {
      setShowErrors(true);
      toast.error(firstError);
      return false;
    }
    const clean = rows.map(r =>
      r.activityType === 'custom'
        ? { ...r, customActivity: r.customActivity!.trim(), activityName: r.customActivity!.trim(), activityId: `custom:${r.customActivity!.trim()}` }
        : r
    );
    setShowErrors(false);

    try {
      const saved = await save.mutateAsync({
        id: isCreate ? undefined : stored!.id,
        startDate: periodStart,
        endDate: periodEnd,
        entries: clean,
      });
      if (isCreate) {
        toast.success('Timesheet created');
        router.replace(`${LIST_PATH}/${saved.id}${thenSubmit ? '?submit=1' : ''}`);
      } else {
        setRows(saved.entries);
        toast.success('Timesheet saved');
      }
      return true;
    } catch (e) {
      toast.error(apiError(e, "The timesheet couldn't be saved."));
      return false;
    }
  };

  const handleSubmitClick = async () => {
    if (isCreate) {
      await handleSave(true); // the saved timesheet opens with the confirmation
      return;
    }
    if (isDirty && !(await handleSave())) return;
    setShowSubmitDialog(true);
  };

  // Default approver: the one already on the timesheet, else the staff member's supervisor
  // (only on your own timesheet: viewing someone else's used to show *your* supervisor as their
  // approver, e.g. an ad hoc staff member's timesheet named the HR viewer's own supervisor)
  const isOwnTimesheet = !employeeId || employeeId === (me as any)?.id;
  const defaultApprover = stored?.approverId
    ? { id: stored.approverId, name: stored.approverName || 'the approver' }
    : isOwnTimesheet ? (me?.supervisor ?? null) : null;
  const defaultApproverName =
    defaultApprover?.name ?? (isOwnTimesheet ? 'HR' : "Not assigned - the employee's supervisor or HR can approve");
  const approverOptions = approvers.filter(a => a.id !== employeeId && a.id !== defaultApprover?.id);

  const handleSubmit = async () => {
    const chosen = approverId === DEFAULT_APPROVER ? defaultApprover?.id : approverId;
    try {
      await submit.mutateAsync({ id: stored!.id, approverId: chosen });
      setShowSubmitDialog(false);
      toast.success(status === 'rejected' ? 'Timesheet resubmitted for approval' : 'Timesheet submitted for approval');
    } catch (e) {
      toast.error(apiError(e, "The timesheet couldn't be submitted."));
    }
  };

  const handleApprove = async () => {
    const r = await approve.mutateAsync([stored!.id]);
    if (r.failed.length) toast.error(r.failed[0]);
    else toast.success('Timesheet approved');
  };

  const handleReject = async () => {
    if (!rejectionComment.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }
    const r = await reject.mutateAsync({ ids: [stored!.id], reason: rejectionComment.trim() });
    if (r.failed.length) {
      toast.error(r.failed[0]);
      return;
    }
    setShowRejectDialog(false);
    setRejectionComment('');
    toast.success('Timesheet rejected');
  };

  const handleWeekChange = async (newStart: string) => {
    if (isDirty) {
      toast.error('Save your changes before switching weeks');
      return;
    }
    try {
      const res = await AxiosWithToken.get('hr/time-sheet/time-sheet/', {
        params: { employee: employeeId, start_date: newStart, size: 1 },
      });
      let d: any = res.data;
      while (d && !Array.isArray(d) && d.data !== undefined && !d.results) d = d.data;
      const target = (Array.isArray(d) ? d : d?.results || [])[0];
      if (target) router.push(`${LIST_PATH}/${target.id}`);
      else toast.info(`No timesheet for ${formatTimesheetPeriod(newStart, format(addDays(parseISO(newStart), 6), 'yyyy-MM-dd'))}`);
    } catch {
      toast.error("Couldn't open that week.");
    }
  };

  // ----- render -----
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <Button variant="ghost" size="icon" onClick={() => router.push(LIST_PATH)} aria-label="Back to timesheets">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-gray-900">{isCreate ? 'New Timesheet' : 'Timesheet'}</h1>
            <p className="text-sm text-gray-600 mt-1">
              {employeeName} · Period: {formatTimesheetPeriod(periodStart, periodEnd)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-gray-600 uppercase tracking-wide">Total Hours</p>
            <p className="text-2xl font-bold text-gray-900 tabular-nums">{totalHours.toFixed(2)}</p>
          </div>
          <StatusBadge status={status} className="text-sm px-3 py-1" />
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <>
              <Button size="sm" onClick={handleAddEntry}>
                <Plus className="h-4 w-4 mr-1.5" />
                Add Entry
              </Button>
              <Button size="sm" variant="outline" onClick={() => setRows([])} disabled={rows.length === 0}>
                Clear All
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleSave()} disabled={(!isDirty && !isCreate) || save.isPending}>
                <Save className="h-4 w-4 mr-1.5" />
                {save.isPending ? 'Saving…' : 'Save'}
              </Button>
              {isDirty && <span className="text-xs text-amber-700 bg-amber-50 rounded px-2 py-1">Unsaved changes</span>}
            </>
          )}
          {!canEdit && (
            <span className="text-sm text-gray-600">
              {status === 'approved'
                ? 'This timesheet is approved and locked.'
                : status === 'submitted'
                ? 'This timesheet is awaiting approval and is read-only.'
                : `This is ${employeeName}'s timesheet; only they can edit it.`}
            </span>
          )}
        </div>
        {!isCreate && (
          <WeekNavigator startDate={periodStart} endDate={periodEnd} onWeekChange={handleWeekChange} canNavigate />
        )}
      </div>

      {/* Entries */}
      <Card className="p-0 overflow-hidden">
        <TimesheetEntriesTable
          entries={rows}
          onChange={setRows}
          periodStart={periodStart}
          periodEnd={periodEnd}
          blockedDates={blockedDates}
          readonly={!canEdit}
          errors={showErrors ? errors : undefined}
        />
      </Card>

      {/* Weekly summary of the rows above */}
      <WeeklySummary entries={rows} weekStart={periodStart} blockedDates={blockedDates} />

      {/* Approval Workflow */}
      <Card className="p-6 space-y-4">
        <InfoHeading as="h3" className="text-lg font-semibold text-gray-900" info={timesheetHelp.approvalWorkflow}>
          Approval Workflow
        </InfoHeading>

        {status === 'rejected' && (stored?.rejectionComment || stored?.rejectionReason) && (
          <div className="p-4 bg-red-50 border border-red-200 rounded">
            <p className="text-sm font-semibold text-red-800">
              Rejection Reason{stored?.rejectedBy ? ` (${stored.rejectedBy})` : ''}:
            </p>
            <p className="text-sm text-red-700 mt-1">{stored?.rejectionComment || stored?.rejectionReason}</p>
          </div>
        )}

        {canEdit && (
          <div className="space-y-1.5 max-w-xl">
            <FieldLabel htmlFor="approver" className="text-sm font-medium text-gray-900" info={timesheetHelp.approver} infoLabel="Select Approver">
              Select Approver <span className="text-gray-500 font-normal">(Optional)</span>
            </FieldLabel>
            <Select value={approverId} onValueChange={setApproverId}>
              <SelectTrigger id="approver">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DEFAULT_APPROVER}>
                  {!defaultApprover
                    ? 'Default — HR (no supervisor set)'
                    : stored?.approverId
                    ? `Default — ${defaultApprover.name} (current approver)`
                    : `Default — ${defaultApprover.name} (your supervisor)`}
                </SelectItem>
                {approverOptions.map(emp => (
                  <SelectItem key={emp.id} value={emp.id}>
                    {emp.name}
                    {emp.position ? ` (${emp.position})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {(status === 'submitted' || status === 'approved') && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded">
            <p className="text-sm font-semibold text-blue-800">Approver:</p>
            <p className="text-sm text-blue-700">
              {stored?.approvedBy || stored?.approverName || defaultApproverName}
              {status === 'approved' && stored?.approvedAt && ` · approved ${format(parseISO(stored.approvedAt), 'MMM d, yyyy')}`}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          {canEdit && (
            <Button onClick={handleSubmitClick} disabled={rows.length === 0}>
              <Send className="h-4 w-4 mr-2" />
              {status === 'rejected' ? 'Resubmit for Approval' : 'Submit for Approval'}
            </Button>
          )}

          {status === 'submitted' && (
            <>
              <span className="text-sm text-gray-600 mr-auto">
                ✓ Submitted for approval — waiting for {stored?.approverName || 'the approver'}
              </span>
              {canDecide && (
                <>
                  <span className="text-xs text-gray-500">Approver actions:</span>
                  <Button variant="outline" onClick={() => setShowRejectDialog(true)} disabled={reject.isPending}>
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                  <Button onClick={handleApprove} disabled={approve.isPending}>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Approve
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      </Card>

      {stored && stored.status !== 'draft' && <ApprovalHistoryTimeline timesheet={stored} />}

      {/* Submit confirmation */}
      <ConfirmationDialog
        open={showSubmitDialog}
        title={status === 'rejected' ? 'Resubmit timesheet?' : 'Submit timesheet?'}
        description={`Submit ${totalHours.toFixed(2)} hours to ${
          approverId === DEFAULT_APPROVER
            ? defaultApproverName
            : approvers.find(e => e.id === approverId)?.name ?? 'the approver'
        } for approval? You won't be able to edit it unless it is rejected.`}
        loading={submit.isPending}
        onCancel={() => setShowSubmitDialog(false)}
        onOk={handleSubmit}
      />

      {/* Reject dialog */}
      <Dialog
        open={showRejectDialog}
        onOpenChange={o => {
          setShowRejectDialog(o);
          if (!o) setRejectionComment('');
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Timesheet</DialogTitle>
            <DialogDescription>
              Please provide a reason. It will be shown to the employee so they can fix and resubmit.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Textarea
              placeholder="Enter rejection reason..."
              value={rejectionComment}
              onChange={e => setRejectionComment(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={reject.isPending}
              onClick={() => {
                setShowRejectDialog(false);
                setRejectionComment('');
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleReject} disabled={reject.isPending} className="bg-red-600 hover:bg-red-700">
              <XCircle className="h-4 w-4 mr-2" />
              Reject Timesheet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
