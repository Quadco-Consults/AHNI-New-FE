"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { PublicLoading } from "@/components/public/PublicShell";
import { errorMessage } from "../api";

export function PageHeader({ title, subtitle, back, actions }: { title: string; subtitle?: ReactNode; back?: { href: string; label: string }; actions?: ReactNode }) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          {subtitle && <div className="mt-1 text-sm text-gray-600">{subtitle}</div>}
        </div>
        {actions}
      </div>
    </div>
  );
}

export function Panel({ title, children, className = "", actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-xl border bg-white p-5 shadow-sm ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-semibold text-gray-900">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Pill({ tone, children }: { tone?: string; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone || "border-gray-200 bg-gray-50 text-gray-700"}`}>
      {children}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed p-8 text-center text-sm text-gray-500">{children}</div>;
}

/** Loading / error wrapper for a query. */
export function Loaded<T>({ q, children }: { q: { isLoading: boolean; isError: boolean; error: unknown; data: T | undefined }; children: (d: T) => ReactNode }) {
  if (q.isLoading) return <PublicLoading />;
  if (q.isError || q.data === undefined)
    return <Empty>{errorMessage(q.error, "This page could not be loaded. Refresh to try again.")}</Empty>;
  return <>{children(q.data)}</>;
}

/** Partner-facing wording for application statuses. */
export function applicationLabel(status: string, fallback: string) {
  return (
    {
      SUBMITTED: "Received",
      SHORTLISTED: "Shortlisted",
      UNDER_ASSESSMENT: "Pre-award assessment",
      AWARDED: "Awarded",
      REJECTED: "Not selected",
    } as Record<string, string>
  )[status] || fallback;
}
