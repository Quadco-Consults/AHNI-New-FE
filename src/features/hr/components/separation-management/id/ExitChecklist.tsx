"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import ConfirmationDialog from "@/components/ConfirmationDialog";
import { LoadingSpinner } from "@/components/Loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  PAYMENT_LABEL,
  exitError,
  fmt,
  useExitActions,
  useExitChecklist,
  type ChecklistItem,
  type ExitChecklistData,
  type Stage,
  type StageKey,
} from "../exitApi";
import { downloadExitChecklistPdf } from "../exitChecklistPdf";

const V2 = ["DEPARTMENTAL", "IT", "FINANCE", "HR", "ENTITLEMENTS", "ASSETS", "FINAL"];
// Local date (toISOString is UTC, which is still "yesterday" in the early hours in Nigeria)
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-2">
    <h3 className="text-base font-semibold text-gray-900">{title}</h3>
    {children}
  </section>
);

function SignOff({
  stage,
  label,
  can,
  onRecord,
  busy,
  extra,
}: {
  stage: Stage;
  label: string;
  can: boolean;
  onRecord: (undo: boolean) => void;
  busy: boolean;
  extra?: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3", stage.done ? "bg-green-50/60" : "bg-gray-50")}>
      <div>
        <p className="text-sm font-medium text-gray-900">{label}</p>
        <p className="text-xs text-gray-600">
          {stage.done ? `Signed by ${stage.by?.name ?? "—"} on ${fmt(stage.date)}` : "Not signed yet"}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {extra}
        {can &&
          (stage.done ? (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => onRecord(true)}>
              <RotateCcw className="h-4 w-4 mr-1" /> Undo
            </Button>
          ) : (
            <Button size="sm" disabled={busy} onClick={() => onRecord(false)}>
              <CheckCircle2 className="h-4 w-4 mr-1" /> Sign off
            </Button>
          ))}
      </div>
    </div>
  );
}

function TaskTable({ items, locked, can, onItem }: { items: ChecklistItem[]; locked: boolean; can: boolean; onItem: (i: ChecklistItem, v: any) => void }) {
  return (
    <div className="overflow-x-auto border rounded-lg">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="p-2.5 w-10" />
            <th className="p-2.5 text-left font-medium">Task</th>
            <th className="p-2.5 text-left font-medium whitespace-nowrap">Date Completed</th>
            <th className="p-2.5 text-left font-medium">Point of Contact (POC)</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id} className="border-t">
              <td className="p-2.5">
                <Checkbox
                  checked={i.is_completed}
                  disabled={!can || locked}
                  onCheckedChange={(v) => onItem(i, { completed: !!v, date: today() })}
                  aria-label={i.title}
                />
              </td>
              <td className="p-2.5">
                {i.title}
                {!i.is_mandatory && <span className="ml-1 text-xs text-gray-500">(if applicable)</span>}
              </td>
              <td className="p-2.5 whitespace-nowrap">{i.is_completed ? fmt(i.completed_at) : "—"}</td>
              <td className="p-2.5">{i.completed_by?.name ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function YesNo({ value, disabled, onChange }: { value: string; disabled: boolean; onChange: (v: string) => void }) {
  return (
    <div className="inline-flex rounded-lg border overflow-hidden">
      {(["yes", "no"] as const).map((v) => (
        <button
          key={v}
          type="button"
          disabled={disabled}
          onClick={() => onChange(value === v ? "" : v)}
          className={cn(
            "px-3 py-1 text-xs font-medium capitalize",
            value === v ? (v === "yes" ? "bg-green-600 text-white" : "bg-red-500 text-white") : "bg-white text-gray-600",
            disabled && "opacity-60 cursor-not-allowed"
          )}
        >
          {v}
        </button>
      ))}
    </div>
  );
}

function NoteInput({ item, disabled, onSave }: { item: ChecklistItem; disabled: boolean; onSave: (v: string) => void }) {
  const [v, setV] = useState(item.notes);
  useEffect(() => setV(item.notes), [item.notes]);
  return (
    <Input
      value={v}
      disabled={disabled}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v !== item.notes && onSave(v)}
      placeholder="Comments"
      className="h-8"
    />
  );
}

export default function ExitChecklist({ id }: { id: string }) {
  const { data: d, isLoading, error } = useExitChecklist(id);
  const act = useExitActions(id);
  const [received, setReceived] = useState(today());
  const [remarks, setRemarks] = useState("");
  const [pay, setPay] = useState({ status: "not_submitted", date: "", ref: "" });
  const [confirm, setConfirm] = useState<{ stage: StageKey; undo: boolean; label: string } | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    if (!d) return;
    setRemarks(d.remarks || "");
    setPay({ status: d.payment_status, date: d.payment_date ?? "", ref: d.payment_reference ?? "" });
  }, [d]);

  if (isLoading) return <LoadingSpinner />;
  if (error || !d) return <p className="py-6 text-sm text-gray-600">The exit checklist could not be loaded.</p>;

  const by = (cat: string) => d.items.filter((i) => i.category === cat);
  const isOld = d.items.some((i) => !V2.includes(i.category)) || d.items.length === 0;
  const busy = act.stage.isPending || act.item.isPending || act.details.isPending;

  const onItem = async (i: ChecklistItem, v: any) => {
    try {
      await act.item.mutateAsync({ item: i.id, ...v });
    } catch (e) {
      toast.error(exitError(e));
    }
  };
  const runStage = async () => {
    if (!confirm) return;
    try {
      await act.stage.mutateAsync({ stage: confirm.stage, undo: confirm.undo, ...(confirm.stage === "checklist_received" ? { date: received } : {}) });
      toast.success(confirm.undo ? "Undone" : `${confirm.label} recorded`);
    } catch (e) {
      toast.error(exitError(e));
    } finally {
      setConfirm(null);
    }
  };
  const sign = (stage: StageKey, label: string) => (undo: boolean) => setConfirm({ stage, undo, label });
  const s = d.stages;
  const sectionSign = (stage: StageKey, label: string, can = d.can_record) => (
    <SignOff stage={s[stage]} label={label} can={can} busy={busy} onRecord={sign(stage, label)} />
  );

  return (
    <div className="space-y-8 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500">Human Resource Department</p>
          <h2 className="text-xl font-bold text-gray-900">Employee Exit Clearance Checklist</h2>
          <p className="text-sm text-gray-600">
            Next step: <span className="font-medium">{d.next_step}</span>
          </p>
        </div>
        <div className="flex gap-2">
          {isOld && d.can_record && (
            <Button variant="outline" onClick={() => setResetOpen(true)}>
              Use AHNi V2.0 checklist
            </Button>
          )}
          <Button variant="outline" onClick={() => downloadExitChecklistPdf(d).catch((e) => toast.error(exitError(e, "Could not create the PDF")))}>
            <Download className="h-4 w-4 mr-1" /> Download PDF
          </Button>
        </div>
      </div>

      <Section title="Employee Details">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 rounded-lg border p-3 text-sm">
          {[
            ["Full Name", d.staff_name],
            ["Employee ID", d.staff_id],
            ["Job Title", d.position],
            ["Department", d.department],
            ["Supervisor's Name", d.supervisor?.name],
            ["Location", d.location],
            ["Date of Separation", fmt(d.exit_date)],
            ["Project", d.project],
            ["Join Date", fmt(d.join_date)],
            ["Timesheet Status", d.timesheet_status.label],
            ["Leave Balance", d.leave_balance.label],
            ["Exit Type", d.separation_type],
          ].map(([k, v]) => (
            <div key={k as string}>
              <p className="text-xs text-gray-500">{k}</p>
              <p className="font-medium text-gray-900">{v || "—"}</p>
            </div>
          ))}
        </div>
        <SignOff
          stage={s.checklist_received}
          label="Exit checklist received from staff"
          can={d.can_record}
          busy={busy}
          onRecord={sign("checklist_received", "Exit checklist received")}
          extra={
            !s.checklist_received.done && d.can_record ? (
              <Input type="date" className="h-8 w-[150px]" value={received} onChange={(e) => setReceived(e.target.value)} aria-label="Date received" />
            ) : undefined
          }
        />
      </Section>

      {isOld ? (
        <p className="text-sm text-gray-600">
          This exit still has the old checklist. {d.can_record ? "Use the AHNi V2.0 checklist (button above) to switch." : ""}
        </p>
      ) : (
        <>
          <Section title="Departmental Clearance">
            <TaskTable items={by("DEPARTMENTAL")} locked={s.dept.done} can={d.can_record} onItem={onItem} />
            {sectionSign("dept", "Supervisor Final Certification — all departmental deliverables and handovers have been completed satisfactorily", d.can_certify_dept)}
          </Section>

          <Section title="IT Clearance">
            <TaskTable items={by("IT")} locked={s.it.done} can={d.can_record} onItem={onItem} />
            {sectionSign("it", "IT Rep signature (IT review)")}
          </Section>

          <Section title="Finance Clearance">
            <TaskTable items={by("FINANCE")} locked={s.finance.done} can={d.can_record} onItem={onItem} />
            {sectionSign("finance", "Finance Rep signature (HQ finance clearance)")}
            {sectionSign("df", "Director of Finance approval")}
          </Section>

          <Section title="Human Resources Clearance">
            <TaskTable items={by("HR")} locked={s.hr.done} can={d.can_record} onItem={onItem} />
            <h4 className="pt-2 text-sm font-semibold text-gray-800">Final Pay Entitlements</h4>
            <div className="divide-y border rounded-lg">
              {by("ENTITLEMENTS").map((i) => (
                <div key={i.id} className="flex items-center justify-between gap-3 p-2.5 text-sm">
                  <span>{i.title}</span>
                  <YesNo value={i.response} disabled={!d.can_record || s.hr.done} onChange={(v) => onItem(i, { response: v })} />
                </div>
              ))}
            </div>
            {sectionSign("hr", "HR Rep signature (HR clearance)")}
          </Section>

          <Section title="Property and Asset Return">
            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-2.5 text-left font-medium">Item</th>
                    <th className="p-2.5 text-left font-medium">Returned?</th>
                    <th className="p-2.5 text-left font-medium">Date Returned</th>
                    <th className="p-2.5 text-left font-medium">POC</th>
                  </tr>
                </thead>
                <tbody>
                  {by("ASSETS").map((i) => (
                    <tr key={i.id} className="border-t">
                      <td className="p-2.5">{i.title}</td>
                      <td className="p-2.5">
                        <YesNo value={i.response} disabled={!d.can_record} onChange={(v) => onItem(i, { response: v, date: today() })} />
                      </td>
                      <td className="p-2.5 whitespace-nowrap">{i.response === "yes" ? fmt(i.completed_at) : "—"}</td>
                      <td className="p-2.5">{i.completed_by?.name ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="Final Clearance Certification">
            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-2.5 text-left font-medium">Item</th>
                    <th className="p-2.5 text-left font-medium">Completed?</th>
                    <th className="p-2.5 text-left font-medium">Comments</th>
                  </tr>
                </thead>
                <tbody>
                  {by("FINAL").map((i) => (
                    <tr key={i.id} className="border-t">
                      <td className="p-2.5">{i.title}</td>
                      <td className="p-2.5">
                        <YesNo value={i.response} disabled={!d.can_record} onChange={(v) => onItem(i, { response: v })} />
                      </td>
                      <td className="p-2.5 min-w-[200px]">
                        <NoteInput item={i} disabled={!d.can_record} onSave={(v) => onItem(i, { notes: v })} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}

      <Section title="Remarks/Comments/Details">
        <Textarea rows={3} value={remarks} disabled={!d.can_record} onChange={(e) => setRemarks(e.target.value)} />
        {d.can_record && remarks !== (d.remarks || "") && (
          <div className="flex justify-end">
            <Button
              size="sm"
              disabled={busy}
              onClick={() =>
                act.details.mutateAsync({ remarks }).then(() => toast.success("Remarks saved"), (e) => toast.error(exitError(e)))
              }
            >
              Save remarks
            </Button>
          </div>
        )}
      </Section>

      <Section title="Terminal Benefit and Final Approval">
        {sectionSign("tb_draft", "Terminal benefit drafted (HR)")}
        {sectionSign("tb_finance", "Terminal benefit approved (Finance)")}
        {sectionSign("md", "HR Manager / MD-CEO approval")}
      </Section>

      <Section title="Payment">
        <div className="grid gap-3 md:grid-cols-[220px_170px_1fr_auto] items-end rounded-lg border p-3">
          <div className="space-y-1">
            <Label className="text-xs">Payment status</Label>
            <Select value={pay.status} disabled={!d.can_record} onValueChange={(v) => setPay({ ...pay, status: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PAYMENT_LABEL).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Payment date</Label>
            <Input type="date" disabled={!d.can_record} value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Payment reference</Label>
            <Input disabled={!d.can_record} value={pay.ref} onChange={(e) => setPay({ ...pay, ref: e.target.value })} placeholder="Bank / transaction reference" />
          </div>
          {d.can_record && (
            <Button
              disabled={busy}
              onClick={() =>
                act.details
                  .mutateAsync({ payment_status: pay.status, payment_date: pay.date, payment_reference: pay.ref })
                  .then(() => toast.success("Payment status saved"), (e) => toast.error(exitError(e)))
              }
            >
              Save
            </Button>
          )}
        </div>
        <Badge variant="default" className="p-1 rounded-lg shadow-none bg-gray-100 text-gray-600 hover:bg-inherit">
          Current: {d.payment_status_label}
        </Badge>
      </Section>

      <ConfirmationDialog
        open={!!confirm}
        title={confirm?.undo ? `Undo "${confirm.label}"?` : `Record "${confirm?.label}"?`}
        description={confirm?.undo ? "The sign-off will be removed." : "Your name and today's date are recorded against this step."}
        loading={act.stage.isPending}
        onCancel={() => setConfirm(null)}
        onOk={runStage}
      />
      <ConfirmationDialog
        open={resetOpen}
        title="Switch to the AHNi V2.0 checklist?"
        description="The old checklist items are replaced by the V2.0 form. Only possible while nothing on it is completed."
        loading={act.reset.isPending}
        onCancel={() => setResetOpen(false)}
        onOk={() =>
          act.reset
            .mutateAsync()
            .then(() => toast.success("Checklist replaced"), (e) => toast.error(exitError(e)))
            .finally(() => setResetOpen(false))
        }
      />
    </div>
  );
}

export type { ExitChecklistData };
