"use client";

/**
 * Small building blocks shared by the procurement compliance screens: the list of policy
 * problems a refusal carries, status badges, a button that says why it is disabled, and a
 * section card.
 */
import React from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PolicyProblems({
  problems,
  title = "The procurement policy does not allow this yet",
  className,
  tone = "error",
  onDismiss,
}: {
  problems?: string[] | null;
  title?: string;
  className?: string;
  tone?: "error" | "warning";
  onDismiss?: () => void;
}) {
  if (!problems || problems.length === 0) return null;
  const colours =
    tone === "error"
      ? "border-red-200 bg-red-50 text-red-900"
      : "border-amber-200 bg-amber-50 text-amber-900";
  return (
    <div role="alert" className={cn("rounded-lg border p-4 text-sm", colours, className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 font-semibold">
          <AlertTriangle size={16} className="shrink-0" />
          {title}
        </div>
        {onDismiss && (
          <button type="button" onClick={onDismiss} className="text-xs underline opacity-80 hover:opacity-100">
            Dismiss
          </button>
        )}
      </div>
      {problems.length === 1 ? (
        <p className="mt-2 leading-6">{problems[0]}</p>
      ) : (
        <ul className="mt-2 list-disc space-y-1 pl-5 leading-6">
          {problems.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function InfoNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex gap-2 rounded-md border border-blue-200 bg-blue-50 p-3 text-xs leading-5 text-blue-900", className)}>
      <Info size={14} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function OkNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex gap-2 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-900", className)}>
      <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

const STATUS_VARIANTS: Record<string, "approved" | "rejected" | "pending" | "underReview" | "outline" | "info" | "warning"> = {
  APPROVED: "approved",
  CLEAR: "approved",
  SIGNED: "approved",
  REJECTED: "rejected",
  ADVERSE: "rejected",
  RETURNED: "warning",
  SUBMITTED: "underReview",
  PENDING: "pending",
  DRAFT: "outline",
};

export function StatusBadge({ status, label }: { status?: string | null; label?: string }) {
  const s = String(status || "").toUpperCase();
  const text = label || (s ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ") : "-");
  return <Badge variant={STATUS_VARIANTS[s] || "outline"}>{text}</Badge>;
}

/** A button that, when disabled, says why underneath (instead of silently greying out). */
export function ReasonButton({
  disabledReason,
  children,
  className,
  ...props
}: ButtonProps & { disabledReason?: string | null }) {
  const disabled = !!disabledReason || props.disabled;
  return (
    <div className="inline-flex flex-col items-start gap-1">
      <Button {...props} disabled={disabled} title={disabledReason || undefined} className={className}>
        {children}
      </Button>
      {disabledReason && <span className="max-w-xs text-xs text-gray-500">{disabledReason}</span>}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  actions,
  children,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-gray-200 bg-white shadow-sm", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div>
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

export function Field({
  label,
  help,
  required,
  children,
  error,
}: {
  label: React.ReactNode;
  help?: React.ReactNode;
  required?: boolean;
  children: React.ReactNode;
  error?: string | null;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-800">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {error ? <p className="text-xs text-red-600">{error}</p> : help ? <p className="text-xs leading-5 text-gray-500">{help}</p> : null}
    </div>
  );
}

export const inputClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

export const fmtDate = (v?: string | null) => {
  if (!v) return "-";
  const d = new Date(v.length === 10 ? `${v}T00:00:00` : v);
  if (isNaN(d.getTime())) return v;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export const fmtDateTime = (v?: string | null) => {
  if (!v) return "-";
  const d = new Date(v);
  if (isNaN(d.getTime())) return v;
  return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export function YesNo({ value }: { value: boolean }) {
  return value ? (
    <span className="inline-flex items-center gap-1 text-green-700">
      <CheckCircle2 size={14} /> Done
    </span>
  ) : (
    <span className="text-gray-500">Not done</span>
  );
}
