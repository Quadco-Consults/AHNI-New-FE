/**
 * Add Leave Entitlement (admin)
 * OrangeHRM "Leave → Entitlements → Add Entitlements".
 *
 * Adds days to one employee, or to every employee matching a department and/or
 * location. Existing entitlements for the same type & period are topped up.
 */

'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CalendarPlus, Info, ShieldAlert, User, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import { cn } from '@/lib/utils';
import { formatDays, getPeriodOptions, periodLabel } from '../lib/leaveEngine';
import {
  currentPeriod,
  employees,
  getEmployee,
  isAdmin,
  leaveActions,
  useCurrentUser,
  useLeaveReady,
  useLeaveState,
} from '../store/leaveStore';
import { FieldLabel } from '@/components/ui/info-tip';
import { leaveHelp } from '@/content/fieldHelp/leave';

type Mode = 'individual' | 'multiple';
const ALL = 'all';
const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b));

function AdminOnlyCard() {
  return (
    <Card className="p-8 text-center max-w-xl mx-auto">
      <ShieldAlert className="h-10 w-10 text-amber-500 mx-auto mb-3" />
      <h2 className="text-lg font-semibold text-gray-900">Only HR admins can manage entitlements</h2>
      <p className="text-sm text-gray-600 mt-1">Only HR can add entitlements.</p>
    </Card>
  );
}

export function AddEntitlementPage() {
  const ready = useLeaveReady();
  const state = useLeaveState();
  const user = useCurrentUser();
  const router = useRouter();
  const params = useSearchParams();

  const periods = useMemo(() => getPeriodOptions(state.periodConfig), [state.periodConfig]);
  const currentStart = currentPeriod(state).start;
  const activeTypes = state.leaveTypes.filter(t => t.isActive);

  const paramEmployee = params?.get('employee');
  const paramType = params?.get('type');

  const [mode, setMode] = useState<Mode>('individual');
  const [employeeId, setEmployeeId] = useState<string>(
    paramEmployee && getEmployee(paramEmployee) ? paramEmployee : ''
  );
  const [department, setDepartment] = useState<string>(ALL);
  const [location, setLocation] = useState<string>(ALL);
  const [leaveTypeId, setLeaveTypeId] = useState<string>(
    paramType && state.leaveTypes.some(t => t.id === paramType && t.isActive) ? paramType : ''
  );
  const [periodStart, setPeriodStart] = useState<string>(currentStart);
  const [daysInput, setDaysInput] = useState('');
  const [error, setError] = useState<string>();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const period = periods.find(p => p.start === periodStart) ?? periods[1];
  const days = Number(daysInput);
  const daysValid = daysInput.trim() !== '' && !Number.isNaN(days) && days > 0;

  const departments = useMemo(() => uniq(employees.map(e => e.department).filter(Boolean)), [employees.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const locations = useMemo(() => uniq(employees.map(e => e.location).filter(Boolean)), [employees.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const matched = useMemo(
    () =>
      employees.filter(
        e => (department === ALL || e.department === department) && (location === ALL || e.location === location)
      ),
    // recomputed when the staff list arrives (it was computed once, before loading, on a direct visit)
    [department, location, employees.length] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const existingFor = (empId: string) =>
    state.entitlements.find(
      e => e.employeeId === empId && e.leaveTypeId === leaveTypeId && e.periodStart === period.start
    );

  const targetIds = mode === 'individual' ? (employeeId ? [employeeId] : []) : matched.map(e => e.id);
  const alreadyHave = leaveTypeId ? targetIds.filter(id => existingFor(id)).length : 0;
  const existingIndividual = mode === 'individual' && employeeId && leaveTypeId ? existingFor(employeeId) : undefined;
  const leaveType = state.leaveTypes.find(t => t.id === leaveTypeId);

  if (!ready) return null;
  if (!isAdmin(user)) return <AdminOnlyCard />;

  const save = async () => {
    const res = await leaveActions.addEntitlements({
      employeeIds: targetIds,
      leaveTypeId,
      period,
      days: daysInput.trim() === '' ? NaN : days,
      actorId: user.id,
    });
    setConfirmOpen(false);
    if (res.error) return setError(res.error);
    const n = res.created + res.updated;
    toast.success(`Entitlement added for ${n} employee(s)${res.updated ? ` (${res.updated} updated)` : ''}`);
    if (mode === 'individual') router.push(`/dashboard/leave/entitlements?employee=${employeeId}`);
    else router.push('/dashboard/leave/entitlements');
  };

  const onSubmit = () => {
    setError(undefined);
    if (mode === 'individual' && !employeeId) return setError('Select an employee');
    if (mode === 'multiple' && matched.length === 0) return setError('No employees match the selected department and location');
    if (!leaveTypeId) return setError('Select a leave type');
    if (!daysValid) return setError('Enter the number of days to add');
    if (mode === 'multiple') return setConfirmOpen(true);
    save();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <CalendarPlus className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">Add Leave Entitlement</h1>
          </div>
          <p className="text-sm text-gray-600">
            Grant leave days to an employee or a group. Existing entitlements for the same type and period are topped up.
          </p>
        </div>
        <Button variant="outline" onClick={() => router.push('/dashboard/leave/entitlements')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Entitlements
        </Button>
      </div>

      <Card className="p-6 max-w-3xl">
        <form
          className="space-y-5"
          onSubmit={e => {
            e.preventDefault();
            onSubmit();
          }}
        >
          {/* Add to */}
          <div className="space-y-1.5">
            <FieldLabel info={leaveHelp.addTo}>Add to</FieldLabel>
            <div className="inline-flex rounded-md border p-1 bg-gray-50" role="radiogroup" aria-label="Add to">
              {(
                [
                  { v: 'individual', label: 'Individual Employee', icon: User },
                  { v: 'multiple', label: 'Multiple Employees', icon: Users },
                ] as const
              ).map(o => (
                <button
                  key={o.v}
                  type="button"
                  role="radio"
                  aria-checked={mode === o.v}
                  onClick={() => {
                    setMode(o.v);
                    setError(undefined);
                  }}
                  className={cn(
                    'flex items-center gap-1.5 rounded px-3 py-1.5 text-sm transition-colors',
                    mode === o.v ? 'bg-white shadow-sm text-gray-900 font-medium' : 'text-gray-600 hover:text-gray-900'
                  )}
                >
                  <o.icon className="h-4 w-4" />
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'individual' ? (
            <div className="space-y-1.5">
              <Label>
                Employee <span className="text-red-500">*</span>
              </Label>
              <Select
                value={employeeId}
                onValueChange={v => {
                  setEmployeeId(v);
                  setError(undefined);
                }}
              >
                <SelectTrigger className="md:w-[360px]">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map(e => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.name} ({e.employeeNo})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Department</Label>
                  <Select value={department} onValueChange={setDepartment}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>All departments</SelectItem>
                      {departments.map(d => (
                        <SelectItem key={d} value={d}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Location</Label>
                  <Select value={location} onValueChange={setLocation}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>All locations</SelectItem>
                      {locations.map(l => (
                        <SelectItem key={l} value={l}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="rounded-md border bg-gray-50 p-3 text-sm">
                <div className="font-medium text-gray-900">
                  {matched.length} employee{matched.length === 1 ? '' : 's'} matched
                </div>
                {matched.length > 0 && (
                  <ul className="mt-1.5 flex flex-wrap gap-1.5">
                    {matched.map(e => (
                      <li
                        key={e.id}
                        className={cn(
                          'rounded-full border bg-white px-2 py-0.5 text-xs text-gray-700',
                          leaveTypeId && existingFor(e.id) && 'border-blue-200 bg-blue-50 text-blue-800'
                        )}
                        title={leaveTypeId && existingFor(e.id) ? 'Already has an entitlement — will be topped up' : undefined}
                      >
                        {e.name}
                      </li>
                    ))}
                  </ul>
                )}
                {leaveTypeId && alreadyHave > 0 && (
                  <p className="mt-2 text-xs text-gray-500">
                    Highlighted employees already have a {leaveType?.name} entitlement for this period and will be topped up.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <FieldLabel required info={leaveHelp.leaveType}>Leave Type</FieldLabel>
              <Select
                value={leaveTypeId}
                onValueChange={v => {
                  setLeaveTypeId(v);
                  setError(undefined);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select leave type" />
                </SelectTrigger>
                <SelectContent>
                  {activeTypes.map(t => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <FieldLabel required info={leaveHelp.entitlementPeriod}>Leave Period</FieldLabel>
              <Select value={period.start} onValueChange={setPeriodStart}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {periods.map(p => (
                    <SelectItem key={p.start} value={p.start}>
                      {periodLabel(p)}
                      {p.start === currentStart && ' (current)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="ent-days" required info={leaveHelp.entitlementDays}>Entitlement (days)</FieldLabel>
              <Input
                id="ent-days"
                type="number"
                min={0.5}
                max={365}
                step={0.5}
                placeholder="e.g. 20"
                value={daysInput}
                onChange={e => {
                  setDaysInput(e.target.value);
                  setError(undefined);
                }}
                className="tabular-nums"
              />
            </div>
          </div>

          {existingIndividual && (
            <div className="flex gap-2 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Existing entitlement value <span className="font-semibold tabular-nums">{formatDays(existingIndividual.days)}</span>{' '}
                will be updated to{' '}
                <span className="font-semibold tabular-nums">
                  {formatDays(existingIndividual.days + (daysValid ? days : 0))}
                </span>
                .
              </span>
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => router.push('/dashboard/leave/entitlements')}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Card>

      <ConfirmationDialog
        open={confirmOpen}
        title={`Add entitlement to ${targetIds.length} employees?`}
        description={`This will add ${formatDays(daysValid ? days : 0)} days of ${leaveType?.name ?? 'leave'} (${periodLabel(period)}) to ${targetIds.length} employee${targetIds.length === 1 ? '' : 's'} (${alreadyHave} already have an entitlement and will be topped up).`}
        onCancel={() => setConfirmOpen(false)}
        onOk={save}
      />
    </div>
  );
}
