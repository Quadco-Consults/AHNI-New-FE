/**
 * Apply / Assign Leave form (OrangeHRM rules, AHNi fields).
 *  - Apply: the signed-in staff member applies; it goes to their supervisor (or a chosen approver).
 *  - Assign: HR records leave for a staff member; it is approved immediately.
 *    Insufficient balance needs confirmation instead of blocking.
 *  Full days, or a half day (morning / afternoon) on a single date. Saved on the server.
 *  The server's leave rules (Shared Services Manual v1.8, 5.5) are checked as the form is filled
 *  (POST hr/leave-request/validate/) and shown before submitting; they are authoritative.
 */

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { format, parseISO } from 'date-fns';
import { AlertTriangle, CalendarDays, CheckCircle2, Info, Loader2, Paperclip, Send, ShieldCheck, UserPlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FieldLabel, InfoHeading, InfoTip } from '@/components/ui/info-tip';
import { leaveHelp } from '@/content/fieldHelp/leave';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import { toast } from 'sonner';
import { DAY_LENGTH_LABEL, formatDays } from '../lib/leaveEngine';
import {
  NO_BALANCE_CODES,
  type ServerValidation,
  defaultApproverId,
  documentsRequired,
  employeeName,
  employees,
  getEmployee,
  leaveActions,
  previewApplication,
  subordinatesOf,
  useActiveLeaveTypes,
  useCurrentUser,
  useLeaveState,
  validateOnServer,
} from '../store/leaveStore';
import { LeaveTypeLabel } from './LeaveStatus';
import type { DayLength, DurationSpec, LeaveApplicationInput, PartialDays } from '../types';

const DEFAULT_APPROVER = '__default__';
const NONE = '__none__';

const SINGLE_OPTIONS: DayLength[] = ['full', 'half_morning', 'half_afternoon'];
const PARTIAL_DURATION_OPTIONS: DayLength[] = ['half_morning', 'half_afternoon', 'specify_time'];
const PARTIAL_OPTIONS: { value: PartialDays; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'all', label: 'All Days' },
  { value: 'start', label: 'Start Day Only' },
  { value: 'end', label: 'End Day Only' },
  { value: 'start_end', label: 'Start and End Day' },
];

export function LeaveApplicationForm({ mode }: { mode: 'apply' | 'assign' }) {
  const router = useRouter();
  const state = useLeaveState();
  const user = useCurrentUser();

  const assignable = mode === 'assign' ? subordinatesOf(user) : [];
  const [employeeId, setEmployeeId] = useState(mode === 'apply' ? user.id : '');
  const effectiveEmployeeId = mode === 'apply' ? user.id : employeeId;
  const employee = getEmployee(effectiveEmployeeId);

  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [singleDay, setSingleDay] = useState<DurationSpec>({ length: 'full' });
  const [partialDays, setPartialDays] = useState<PartialDays>('none');
  const [startDuration, setStartDuration] = useState<DurationSpec>({ length: 'half_morning' });
  const [endDuration, setEndDuration] = useState<DurationSpec>({ length: 'half_afternoon' });
  const [reason, setReason] = useState('');
  const [approverId, setApproverId] = useState(DEFAULT_APPROVER);
  const [backupPersonId, setBackupPersonId] = useState(NONE);
  const [handoverNotes, setHandoverNotes] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [confirmOverBalance, setConfirmOverBalance] = useState(false);
  const [isEmergency, setIsEmergency] = useState(false);
  const [saving, setSaving] = useState(false);
  // Policy details (Manual 5.5.1 / 5.5.4 / 5.5.5)
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [childBirthDate, setChildBirthDate] = useState('');
  const [holidayWorkedDate, setHolidayWorkedDate] = useState('');
  const [returnIntentionConfirmed, setReturnIntentionConfirmed] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  const activeTypes = useActiveLeaveTypes(state);
  // Manual 5.5.5: maternity leave for female staff, paternity leave for male staff (the server checks too)
  const fitsGender = (name: string) => {
    const g = String(employee?.gender || '').toUpperCase();
    const n = name.toLowerCase();
    if (!g) return true;
    if (n.includes('maternity')) return g === 'FEMALE';
    if (n.includes('paternity')) return g === 'MALE';
    return true;
  };
  const leaveTypes = effectiveEmployeeId ? activeTypes.filter(t => fitsGender(t.name)) : [];
  const code = leaveTypes.find(t => t.id === leaveTypeId)?.code ?? '';
  const skipBalance = NO_BALANCE_CODES.includes(code);
  const isSingle = !!fromDate && fromDate === toDate;
  const isMulti = !!fromDate && !!toDate && toDate > fromDate;

  const input: LeaveApplicationInput = {
    employeeId: effectiveEmployeeId,
    leaveTypeId,
    fromDate,
    toDate,
    singleDay,
    partialDays: isMulti ? partialDays : 'none',
    startDuration,
    endDuration,
    reason,
    backupPersonId: backupPersonId === NONE ? undefined : backupPersonId,
    handoverNotes,
    approverId: approverId === DEFAULT_APPROVER ? undefined : approverId,
    expectedDeliveryDate: code === 'ML' ? expectedDeliveryDate || undefined : undefined,
    childBirthDate: code === 'PL' ? childBirthDate || undefined : undefined,
    holidayWorkedDate: code === 'PHL' ? holidayWorkedDate || undefined : undefined,
    returnIntentionConfirmed: code === 'LWOP' ? returnIntentionConfirmed : undefined,
  };

  // ----- server rules (debounced) -----
  const [server, setServer] = useState<ServerValidation | null>(null);
  const [checking, setChecking] = useState(false);
  const checkSeq = useRef(0);
  const checkKey = JSON.stringify([
    effectiveEmployeeId, leaveTypeId, fromDate, toDate, isSingle ? singleDay.length : 'full', isEmergency,
    input.expectedDeliveryDate, input.childBirthDate, input.holidayWorkedDate, input.returnIntentionConfirmed,
  ]);
  useEffect(() => {
    const ready = !!effectiveEmployeeId && !!leaveTypeId && !!fromDate && !!toDate && toDate >= fromDate;
    if (!ready) {
      setServer(null);
      setChecking(false);
      return;
    }
    const seq = ++checkSeq.current;
    setChecking(true);
    const t = setTimeout(async () => {
      const result = await validateOnServer(input, { mode, isEmergency });
      if (seq !== checkSeq.current) return; // a newer check is running
      setServer(result);
      setChecking(false);
    }, 450);
    return () => clearTimeout(t);
  }, [checkKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const preview = useMemo(() => previewApplication(state, input), [state, JSON.stringify(input)]); // eslint-disable-line react-hooks/exhaustive-deps

  // Required-field errors only after a submit attempt; rule errors (overlap, no working days…) live.
  const requiredErrors = [
    !effectiveEmployeeId && 'Select an employee',
    !leaveTypeId && 'Select a leave type',
    !fromDate && 'Select a From date',
    !toDate && 'Select a To date',
    !reason.trim() && 'Enter a reason for the leave',
    mode === 'apply' && backupPersonId === NONE && 'Select a backup person who will cover your duties',
    mode === 'apply' && !handoverNotes.trim() && 'Add handover notes for your backup person',
  ].filter(Boolean) as string[];
  const insufficient = preview.insufficient && !skipBalance;
  const workDays = server?.calculatedDays?.workDaysCount ?? preview.total;
  const docsNeeded = documentsRequired(code, workDays);
  // Policy fields the server also checks; flagged here so the form shows them next to the field.
  const policyErrors = [
    code === 'ML' && !expectedDeliveryDate && 'Enter the expected delivery date certified by a medical practitioner (5.5.5).',
    code === 'PL' && !childBirthDate && "Enter the child's date of birth or adoption date (5.5.5).",
    code === 'PHL' && !holidayWorkedDate && 'Enter the public holiday you worked (5.5.1).',
    code === 'LWOP' && !returnIntentionConfirmed &&
      'Leave without pay needs your written confirmation that you intend to return to work at AHNi (5.5.4).',
    mode === 'apply' && docsNeeded && files.length === 0 && `Attach ${docsNeeded}.`,
  ].filter(Boolean) as string[];
  const serverErrors = server?.errors ?? [];
  const ruleErrors = [...preview.errors.filter(e => !e.startsWith('Select ')), ...serverErrors].filter(
    (e, i, all) => all.indexOf(e) === i
  );
  const blockingInsufficient = insufficient && mode === 'apply';

  const defaultApproverKey = effectiveEmployeeId ? defaultApproverId(effectiveEmployeeId) : '';
  const defaultApproverName = defaultApproverKey ? employeeName(defaultApproverKey) : 'HR (no supervisor set)';
  // Any staff member; the server accepts the supervisor, HR or anyone allowed to approve.
  const approverOptions = employees
    .filter(e => e.id !== effectiveEmployeeId && e.id !== defaultApproverKey)
    .sort((a, b) => a.name.localeCompare(b.name));
  const backupOptions = employees.filter(e => e.id !== effectiveEmployeeId);

  // ----- handlers -----
  const onFromChange = (v: string) => {
    setFromDate(v);
    if (!toDate || toDate < v) setToDate(v); // OrangeHRM: To follows From
  };

  const submit = async (allowInsufficient = false) => {
    setAttempted(true);
    if (checking) {
      toast.error('Still checking the leave rules. Try again in a moment.');
      return;
    }
    if (requiredErrors.length || policyErrors.length || ruleErrors.length || blockingInsufficient) {
      toast.error(requiredErrors[0] || policyErrors[0] || ruleErrors[0] || 'Balance not sufficient for this request');
      return;
    }
    if (mode === 'assign' && insufficient && !allowInsufficient) {
      setConfirmOverBalance(true);
      return;
    }
    setSaving(true);
    const { request, errors } = await leaveActions.submitApplication(input, {
      actorId: user.id,
      mode,
      allowInsufficient,
      isEmergency,
      files,
    });
    if (errors.length || !request) {
      setSaving(false);
      toast.error(errors[0] ?? 'Could not submit leave');
      return;
    }
    // Stay in the "submitting" state until the page changes: the refreshed data now holds this
    // request, so the overlap check would otherwise flag the request against itself.
    const approverName = input.approverId ? employeeName(input.approverId) : defaultApproverName;
    toast.success(
      mode === 'apply'
        ? `Leave submitted: ${formatDays(preview.total)} day(s) sent to ${approverName} for approval`
        : `Assigned ${formatDays(preview.total)} day(s) to ${employeeName(effectiveEmployeeId)} (approved)`
    );
    router.push(`/dashboard/leave/requests/${request.id}`);
  };

  // ----- guards -----
  if (mode === 'assign' && assignable.length === 0) {
    return (
      <Card className="p-10 text-center">
        <p className="font-medium text-gray-900">You can&apos;t assign leave</p>
        <p className="text-sm text-gray-600 mt-1">
          Only HR can record leave for other staff. To take leave yourself, use Apply.
        </p>
      </Card>
    );
  }

  const durationSelect = (
    value: DurationSpec,
    onChange: (v: DurationSpec) => void,
    options: DayLength[],
    id: string,
    label: string
  ) => (
    <div className="space-y-1.5">
      <FieldLabel htmlFor={id} info={value.length === 'specify_time' ? leaveHelp.specifyTime : leaveHelp.duration}>
        {label}
      </FieldLabel>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={value.length}
          onValueChange={v =>
            onChange(
              v === 'specify_time'
                ? { length: 'specify_time', startTime: value.startTime || '09:00', endTime: value.endTime || '13:00' }
                : { length: v as DayLength }
            )
          }
        >
          <SelectTrigger id={id} className="w-[220px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map(o => (
              <SelectItem key={o} value={o}>
                {DAY_LENGTH_LABEL[o]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {value.length === 'specify_time' && (
          <div className="flex items-center gap-2 text-sm">
            <Input
              type="time"
              step={900}
              className="w-[120px]"
              value={value.startTime ?? ''}
              onChange={e => onChange({ ...value, startTime: e.target.value })}
              aria-label={`${label} from time`}
            />
            <span className="text-gray-500">to</span>
            <Input
              type="time"
              step={900}
              className="w-[120px]"
              value={value.endTime ?? ''}
              onChange={e => onChange({ ...value, endTime: e.target.value })}
              aria-label={`${label} to time`}
            />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
      {/* ---------------- Form ---------------- */}
      <Card className="p-6 space-y-6">
        {/* Who */}
        {mode === 'apply' ? (
          <div className="rounded-lg bg-gray-50 border px-4 py-3">
            <p className="text-xs text-gray-500">Applying as</p>
            <p className="font-medium text-gray-900">{user.name}</p>
            <p className="text-xs text-gray-500">
              {user.jobTitle} · {user.email}
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <FieldLabel htmlFor="employee" required info={leaveHelp.employee}>
              Employee
            </FieldLabel>
            <Select
              value={employeeId || undefined}
              onValueChange={v => {
                setEmployeeId(v);
                setLeaveTypeId('');
              }}
            >
              <SelectTrigger id="employee" className={attempted && !employeeId ? 'border-red-500' : ''}>
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                {assignable.map(e => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name} — {e.jobTitle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Leave type + balance */}
        <div className="space-y-1.5">
          <FieldLabel htmlFor="leave-type" required info={leaveHelp.leaveType}>
            Leave Type
          </FieldLabel>
          <Select
            value={leaveTypeId || undefined}
            onValueChange={v => {
              setLeaveTypeId(v);
              setExpectedDeliveryDate('');
              setChildBirthDate('');
              setHolidayWorkedDate('');
              setReturnIntentionConfirmed(false);
            }}
            disabled={!effectiveEmployeeId}
          >
            <SelectTrigger id="leave-type" className={attempted && !leaveTypeId ? 'border-red-500' : ''}>
              <SelectValue placeholder={effectiveEmployeeId ? 'Select leave type' : 'Select employee first'} />
            </SelectTrigger>
            <SelectContent>
              {leaveTypes.map(t => (
                <SelectItem key={t.id} value={t.id}>
                  <LeaveTypeLabel type={t} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {preview.balance && !skipBalance && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
              <div>
                <p className="flex items-center gap-1 text-xs text-blue-700">
                  Available balance <InfoTip label="Available balance" content={leaveHelp.balance} />
                </p>
                <p className={`text-2xl font-bold tabular-nums ${preview.balance.available < 0 ? 'text-red-600' : 'text-blue-900'}`}>
                  {formatDays(preview.balance.available)} days
                </p>
              </div>
              <dl className="grid grid-cols-4 gap-x-4 text-xs text-blue-900">
                {(['entitled', 'pending', 'scheduled', 'taken'] as const).map(k => (
                  <div key={k} className="text-right">
                    <dt className="capitalize text-blue-700">{k}</dt>
                    <dd className="font-semibold tabular-nums">{formatDays(preview.balance![k])}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="from" required info={leaveHelp.fromDate}>
              From Date
            </FieldLabel>
            <Input
              id="from"
              type="date"
              value={fromDate}
              onChange={e => onFromChange(e.target.value)}
              className={attempted && !fromDate ? 'border-red-500' : ''}
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="to" required info={leaveHelp.toDate}>
              To Date
            </FieldLabel>
            <Input
              id="to"
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={e => setToDate(e.target.value)}
              className={attempted && !toDate ? 'border-red-500' : ''}
            />
          </div>
        </div>

        {/* Duration / partial days */}
        {isSingle && durationSelect(singleDay, setSingleDay, SINGLE_OPTIONS, 'duration', 'Duration')}
        {isMulti && (
          <p className="text-xs text-gray-500">
            Full days. For a half day, make a separate one-day request.
          </p>
        )}

        {/* Policy details for the chosen leave type (Manual 5.5) */}
        {code === 'ML' && (
          <div className="space-y-1.5">
            <FieldLabel htmlFor="edd" required>Expected Delivery Date</FieldLabel>
            <Input
              id="edd"
              type="date"
              value={expectedDeliveryDate}
              onChange={e => setExpectedDeliveryDate(e.target.value)}
              className={`md:w-[260px] ${attempted && !expectedDeliveryDate ? 'border-red-500' : ''}`}
            />
            <p className="text-xs text-gray-500">
              As certified by a medical practitioner. Maternity leave is 12 consecutive weeks after one year of service
              (6 weeks before that), can start at most 6 weeks before this date, and the form is due at least 10 weeks
              before it (5.5.5).
            </p>
          </div>
        )}
        {code === 'PL' && (
          <div className="space-y-1.5">
            <FieldLabel htmlFor="cbd" required>Date of Birth / Adoption</FieldLabel>
            <Input
              id="cbd"
              type="date"
              value={childBirthDate}
              onChange={e => setChildBirthDate(e.target.value)}
              className={`md:w-[260px] ${attempted && !childBirthDate ? 'border-red-500' : ''}`}
            />
            <p className="text-xs text-gray-500">
              Paternity leave is 5 working days, taken within the first 3 months after the birth or adoption (5.5.5).
            </p>
          </div>
        )}
        {code === 'PHL' && (
          <div className="space-y-1.5">
            <FieldLabel htmlFor="hwd" required>Public Holiday Worked</FieldLabel>
            <Input
              id="hwd"
              type="date"
              value={holidayWorkedDate}
              onChange={e => setHolidayWorkedDate(e.target.value)}
              className={`md:w-[260px] ${attempted && !holidayWorkedDate ? 'border-red-500' : ''}`}
            />
            <p className="text-xs text-gray-500">
              A day off in lieu is one working day for each public holiday worked, taken within one calendar month
              after the holiday (5.5.1).
            </p>
          </div>
        )}
        {code === 'LWOP' && (
          <label
            className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${
              attempted && !returnIntentionConfirmed ? 'border-red-300 bg-red-50' : 'border-amber-200 bg-amber-50'
            }`}
          >
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4"
              checked={returnIntentionConfirmed}
              onChange={e => setReturnIntentionConfirmed(e.target.checked)}
            />
            <span className="text-gray-800">
              I confirm in writing that I intend to return to work at AHNi after this leave.
              <span className="block text-xs text-gray-600 mt-0.5">
                Leave without pay is up to 20 working days a year, needs your Director&apos;s and the Managing
                Director&apos;s approval, and no salary or allowances are paid for these days (5.5.4).
              </span>
            </span>
          </label>
        )}

        {/* Emergency (skips the leave type's notice period) */}
        <label className="flex items-start gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-red-600"
            checked={isEmergency}
            onChange={e => setIsEmergency(e.target.checked)}
          />
          <span>
            This is an emergency{' '}
            <span className="text-gray-500">(leave types with a notice period accept it at short notice)</span>
          </span>
        </label>

        {/* Reason */}
        <div className="space-y-1.5">
          <FieldLabel htmlFor="reason" required info={leaveHelp.reason}>
            Reason for Leave
          </FieldLabel>
          <Textarea
            id="reason"
            rows={3}
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Please provide a reason for your leave request…"
            className={attempted && !reason.trim() ? 'border-red-500' : ''}
          />
        </div>

        {/* Supporting documents */}
        <div className="space-y-1.5">
          <FieldLabel htmlFor="docs" required={mode === 'apply' && !!docsNeeded}>
            Supporting Documents
          </FieldLabel>
          <Input
            id="docs"
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            onChange={e => {
              const picked = Array.from(e.target.files || []);
              setFiles(prev => [...prev, ...picked.filter(f => !prev.some(p => p.name === f.name && p.size === f.size))]);
              e.target.value = '';
            }}
            className={attempted && mode === 'apply' && docsNeeded && files.length === 0 ? 'border-red-500' : ''}
          />
          {docsNeeded ? (
            <p className={`text-xs ${files.length ? 'text-gray-500' : 'text-amber-700'}`}>
              Attach {docsNeeded} (5.5).{' '}
              {mode === 'assign' && 'HR can record the leave first and add the document later.'}
            </p>
          ) : (
            <p className="text-xs text-gray-500">Optional. PDF, image or Word document.</p>
          )}
          {files.length > 0 && (
            <ul className="mt-1 space-y-1">
              {files.map(f => (
                <li key={f.name + f.size} className="flex items-center justify-between gap-2 rounded border bg-gray-50 px-3 py-1.5 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <Paperclip className="h-3.5 w-3.5 shrink-0 text-gray-500" />
                    <span className="truncate">{f.name}</span>
                  </span>
                  <button
                    type="button"
                    className="text-gray-500 hover:text-red-600"
                    aria-label={`Remove ${f.name}`}
                    onClick={() => setFiles(prev => prev.filter(p => p !== f))}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Approver (apply only) */}
        {mode === 'apply' ? (
          <div className="space-y-1.5">
            <FieldLabel htmlFor="approver" info={leaveHelp.approver} infoLabel="Leave Approver">
              Leave Approver <span className="font-normal text-gray-500">(defaults to your supervisor)</span>
            </FieldLabel>
            <Select value={approverId} onValueChange={setApproverId}>
              <SelectTrigger id="approver">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DEFAULT_APPROVER}>Default — {defaultApproverName}</SelectItem>
                {approverOptions.map(e => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name} ({e.jobTitle})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <p className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-800">
            Assigned leave is approved immediately.{' '}
            <InfoTip label="Assigned leave" content={leaveHelp.assignNote} className="align-middle" />
          </p>
        )}

        {/* AHNi: backup + handover */}
        <div className="space-y-1.5">
          <FieldLabel htmlFor="backup" required={mode === 'apply'} info={leaveHelp.backupPerson} infoLabel="Backup Person">
            Backup Person (who will cover your duties)
          </FieldLabel>
          <Select value={backupPersonId} onValueChange={setBackupPersonId}>
            <SelectTrigger id="backup" className={attempted && mode === 'apply' && backupPersonId === NONE ? 'border-red-500' : ''}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Select a backup person…</SelectItem>
              {backupOptions.map(e => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name} — {e.jobTitle}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="handover" required={mode === 'apply'} info={leaveHelp.handoverNotes}>
            Handover Notes
          </FieldLabel>
          <Textarea
            id="handover"
            rows={3}
            value={handoverNotes}
            onChange={e => setHandoverNotes(e.target.value)}
            placeholder="Ongoing tasks, deadlines and instructions for your backup person…"
            className={attempted && mode === 'apply' && !handoverNotes.trim() ? 'border-red-500' : ''}
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t">
          <Button variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button
            onClick={() => submit()}
            disabled={saving || checking || serverErrors.length > 0}
            title={
              checking
                ? 'Checking the leave rules...'
                : serverErrors.length
                  ? 'Fix the problems listed in the leave summary first.'
                  : undefined
            }
          >
            {mode === 'apply' ? <Send className="h-4 w-4 mr-2" /> : <UserPlus className="h-4 w-4 mr-2" />}
            {saving ? 'Submitting…' : mode === 'apply' ? 'Apply' : 'Assign'}
          </Button>
        </div>
      </Card>

      {/* ---------------- Summary ---------------- */}
      <Card className="p-0 overflow-hidden xl:sticky xl:top-4">
        <div className="px-4 py-3 border-b bg-gray-50 flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-gray-600" />
          <InfoHeading as="h2" className="text-sm font-semibold text-gray-900" info={leaveHelp.leaveSummary}>
            Leave summary
          </InfoHeading>
        </div>
        {preview.days.length === 0 ? (
          <p className="px-4 py-8 text-sm text-gray-500 text-center">Pick the dates to see the working days that will be deducted.</p>
        ) : (
          <>
            <ul className="divide-y max-h-[360px] overflow-y-auto text-sm">
              {preview.days.map(d => (
                <li key={d.date} className={`flex items-center justify-between gap-3 px-4 py-2 ${d.days === 0 ? 'text-gray-400 bg-gray-50' : ''}`}>
                  <div className="min-w-0">
                    <p className={d.days === 0 ? '' : 'text-gray-900'}>{format(parseISO(d.date), 'EEE, dd MMM yyyy')}</p>
                    <p className="text-xs truncate">
                      {d.days === 0
                        ? d.note
                        : `${DAY_LENGTH_LABEL[d.length]}${d.length === 'specify_time' ? ` ${d.startTime}–${d.endTime}` : ''}${d.note ? ` · ${d.note}` : ''}`}
                    </p>
                  </div>
                  <span className="tabular-nums font-medium shrink-0">{formatDays(d.days)}</span>
                </li>
              ))}
            </ul>
            <div className="border-t px-4 py-3 space-y-1.5 text-sm">
              <div className="flex justify-between font-semibold text-gray-900">
                <span>Days to deduct</span>
                <span className="tabular-nums">{formatDays(preview.total)}</span>
              </div>
              {preview.balanceAfter !== undefined && !skipBalance && (
                <div className={`flex justify-between ${insufficient ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                  <span>Balance after this request</span>
                  <span className="tabular-nums">{formatDays(preview.balanceAfter)}</span>
                </div>
              )}
              {mode === 'apply' && effectiveEmployeeId && (
                <p className="text-xs text-gray-500 pt-1">
                  Will be sent to{' '}
                  <strong>{approverId === DEFAULT_APPROVER ? defaultApproverName : employeeName(approverId)}</strong> for
                  approval.
                </p>
              )}
            </div>
          </>
        )}
        {/* Server rules (Manual 5.5) */}
        {(checking || server) && (
          <div className="border-t px-4 py-3 space-y-2 text-sm">
            <div className="flex items-center gap-2 font-medium text-gray-900">
              <ShieldCheck className="h-4 w-4 text-gray-600" />
              AHNi leave rules
              {checking && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-500" />}
            </div>
            {server && !checking && (
              <>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-gray-600">
                  {server.leaveYearLabel && (
                    <>
                      <dt>Leave year</dt>
                      <dd className="text-right text-gray-900">{server.leaveYearLabel}</dd>
                    </>
                  )}
                  {server.calculatedDays && (
                    <>
                      <dt>Working days</dt>
                      <dd className="text-right tabular-nums text-gray-900">{formatDays(server.calculatedDays.workDaysCount)}</dd>
                      {server.calculatedDays.holidayDays > 0 && (
                        <>
                          <dt>Public holidays in range</dt>
                          <dd className="text-right tabular-nums text-gray-900">{server.calculatedDays.holidayDays}</dd>
                        </>
                      )}
                    </>
                  )}
                  {server.available !== undefined && !skipBalance && (
                    <>
                      <dt>Available (server)</dt>
                      <dd className="text-right tabular-nums text-gray-900">{formatDays(server.available)}</dd>
                    </>
                  )}
                  {server.advanceDays > 0 && (
                    <>
                      <dt>Advance days (not yet earned)</dt>
                      <dd className="text-right tabular-nums text-amber-700 font-medium">{formatDays(server.advanceDays)}</dd>
                    </>
                  )}
                </dl>
                {server.requiresMdApproval && (
                  <p className="flex gap-2 rounded bg-amber-50 px-2 py-1.5 text-xs text-amber-800">
                    <Info className="h-4 w-4 shrink-0" />
                    Managing Director approval needed
                    {code === 'LWOP' ? ' (with your Director), 5.5.4.' : ' for leave taken before it is earned (5.5.1).'}
                  </p>
                )}
                {server.warnings.map(w => (
                  <p key={w} className="flex gap-2 text-xs text-amber-800">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    {w}
                  </p>
                ))}
                {server.errors.length === 0 && (
                  <p className="flex gap-2 text-xs text-green-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    The request meets the leave rules.
                  </p>
                )}
              </>
            )}
          </div>
        )}
        {!saving &&
          (ruleErrors.length > 0 || insufficient || (attempted && (requiredErrors.length > 0 || policyErrors.length > 0))) && (
          <div className="border-t bg-red-50 px-4 py-3 space-y-1">
            {[...ruleErrors, ...(attempted ? [...requiredErrors, ...policyErrors] : [])].map(e => (
              <p key={e} className="flex gap-2 text-sm text-red-700">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                {e}
              </p>
            ))}
            {insufficient && (
              <p className="flex gap-2 text-sm text-red-700">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                {mode === 'apply'
                  ? 'Balance not sufficient for this request.'
                  : 'This exceeds the employee’s balance — you’ll be asked to confirm.'}
              </p>
            )}
          </div>
        )}
      </Card>

      {/* Assign: over-balance confirmation (OrangeHRM behaviour) */}
      <ConfirmationDialog
        open={confirmOverBalance}
        title="Balance not sufficient"
        description={`${employee?.name ?? 'This employee'} has ${formatDays(preview.balance?.available ?? 0)} day(s) available but this assignment is ${formatDays(preview.total)} day(s). The balance will become ${formatDays(preview.balanceAfter ?? 0)}. Assign anyway?`}
        onCancel={() => setConfirmOverBalance(false)}
        onOk={() => {
          setConfirmOverBalance(false);
          submit(true);
        }}
      />
    </div>
  );
}

