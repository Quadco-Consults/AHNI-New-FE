"use client";

/**
 * Building blocks for record screens with a workflow (list, detail, actions):
 * status pill, page header, workflow timeline, "add a note" dialog, server-message panel,
 * and number formatting. Re-exports the compliance helpers (ReasonButton, SectionCard,
 * Field, inputClass) so every screen disables actions with a visible reason.
 */
import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Circle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  Field,
  InfoNote,
  OkNote,
  PolicyProblems,
  ReasonButton,
  SectionCard,
  fmtDate,
  fmtDateTime,
  inputClass,
} from "@/features/procurement/components/compliance/ComplianceUi";

export { Field, InfoNote, OkNote, ReasonButton, SectionCard, fmtDate, fmtDateTime, inputClass };

export type Tone = "approved" | "rejected" | "pending" | "underReview" | "outline" | "info" | "warning";

/** A status pill: `tones` maps status codes to colours, `label` is the server's display text. */
export function StatusPill({ status, label, tones }: { status?: string | null; label?: string | null; tones: Record<string, Tone> }) {
  const s = String(status || "");
  const text = label || (s ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ") : "-");
  return <Badge variant={tones[s] || "outline"}>{text}</Badge>;
}

/** Server messages for a refused request. */
export function ServerProblems({ problems, onDismiss, title = "This could not be done" }: { problems?: string[] | null; onDismiss?: () => void; title?: string }) {
  return <PolicyProblems problems={problems} title={title} onDismiss={onDismiss} />;
}

export function PageHeader({
  title,
  subtitle,
  backHref,
  backLabel = "Back",
  actions,
  status,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  status?: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      {backHref && (
        <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
          <ArrowLeft size={14} /> {backLabel}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
            {status}
          </div>
          {subtitle && <p className="mt-1 max-w-3xl text-sm text-gray-500">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-start gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export type TimelineStep = {
  label: React.ReactNode;
  by?: string | null;
  on?: string | null;
  done: boolean;
  current?: boolean;
  detail?: React.ReactNode;
};

/** Vertical workflow timeline: done steps ticked with who and when, the current step highlighted. */
export function Timeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="space-y-0">
      {steps.map((s, i) => (
        <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
          {i < steps.length - 1 && (
            <span className={cn("absolute left-[11px] top-6 h-[calc(100%-1.25rem)] w-px", s.done ? "bg-green-300" : "bg-gray-200")} />
          )}
          <span
            className={cn(
              "z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs",
              s.done
                ? "border-green-600 bg-green-600 text-white"
                : s.current
                ? "border-blue-600 bg-white text-blue-600"
                : "border-gray-300 bg-white text-gray-400"
            )}
          >
            {s.done ? <Check size={14} /> : <Circle size={8} className={s.current ? "fill-blue-600" : "fill-gray-300"} />}
          </span>
          <div className="min-w-0 pt-0.5">
            <p className={cn("text-sm font-medium", s.done ? "text-gray-900" : s.current ? "text-blue-800" : "text-gray-500")}>{s.label}</p>
            {s.done && (s.by || s.on) && (
              <p className="text-xs text-gray-500">
                {s.by || ""}
                {s.by && s.on ? ", " : ""}
                {s.on ? (String(s.on).length === 10 ? fmtDate(s.on) : fmtDateTime(s.on)) : ""}
              </p>
            )}
            {!s.done && s.current && <p className="text-xs text-blue-700">Next step</p>}
            {s.detail}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Dialog asking for a note (query reason, review note, close outcome, rejection comment). */
export function NoteDialog({
  open,
  onOpenChange,
  title,
  description,
  label = "Note",
  required,
  confirmLabel = "Confirm",
  busy,
  onConfirm,
  extra,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: string;
  label?: string;
  required?: boolean;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: (note: string) => void;
  extra?: React.ReactNode;
}) {
  const [note, setNote] = useState("");
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) setNote("");
        onOpenChange(v);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {extra}
        <Field label={label} required={required}>
          <textarea className={cn(inputClass, "h-28")} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <ReasonButton
            disabledReason={required && !note.trim() ? `Fill in "${label}" first.` : busy ? "Working..." : null}
            onClick={() => onConfirm(note.trim())}
          >
            {confirmLabel}
          </ReasonButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A label over a value, for detail grids. */
export function KV({ k, v }: { k: React.ReactNode; v: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-gray-500">{k}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap text-gray-900">{v === null || v === undefined || v === "" ? "-" : v}</dd>
    </div>
  );
}

/** Plain table shell for the list screens. */
export function ListTable({
  head,
  children,
  empty,
  isLoading,
  error,
}: {
  head: React.ReactNode[];
  children: React.ReactNode;
  empty?: boolean;
  isLoading?: boolean;
  error?: unknown;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      {isLoading ? (
        <p className="p-6 text-sm text-gray-500">Loading...</p>
      ) : error ? (
        <p className="p-6 text-sm text-red-700">{(error as Error).message}</p>
      ) : empty ? (
        <p className="p-6 text-sm text-gray-500">Nothing to show yet.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              {head.map((h, i) => (
                <th key={i} className="whitespace-nowrap px-4 py-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      )}
    </div>
  );
}

export const td = "px-4 py-3 align-top";
export const tdNum = "px-4 py-3 text-right align-top tabular-nums";

/** 1234.5 -> "1,234.50" (optionally with a currency prefix). */
export function money(v: unknown, prefix = "") {
  const n = Number(v ?? 0);
  if (!isFinite(n)) return "-";
  return `${n < 0 ? "-" : ""}${prefix}${Math.abs(n).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function qty(v: unknown) {
  if (v === null || v === undefined || v === "") return "-";
  const n = Number(v);
  return isFinite(n) ? n.toLocaleString("en-NG", { maximumFractionDigits: 2 }) : String(v);
}

/** Today as YYYY-MM-DD (local date). */
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
