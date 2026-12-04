"use client";

/**
 * Shared layout for every printable AHNi document, in the style of the AHNi Payment Request
 * Form: white A4 page, AHNi logo, organisation name and address, one clear title, Times New
 * Roman, thin black boxes and tables, signature boxes, no colour panels, badges or icons.
 *
 *   <DocumentToolbar onBack={...} onPrint={() => window.print()} />
 *   <DocumentPage>
 *     <DocumentHeader title="Expense Authorisation" reference="EA/0012" date={ea.created_at} />
 *     <DocSection title="Details"><DocFields rows={[["Requested by", name], ...]} /></DocSection>
 *     <table className={docTable}>...</table>
 *     <SignatureBlock signatories={[{ label: "Prepared by", name, position, date, done }]} />
 *     <DocumentFooter note="Status: Approved" />
 *   </DocumentPage>
 */
import type { ReactNode } from "react";
import { format } from "date-fns";
import logoPng from "assets/imgs/logo.png";

export const AHNI_NAME = "Achieving Health Nigeria Initiative (AHNi)";
export const AHNI_ADDRESS = "No. 30 Anthony Enahoro Street, Utako District, Abuja, Nigeria";
export const DOC_FONT = '"Times New Roman", Times, serif';

/* ---------- formatting ---------- */

const toDate = (v: string | number | Date) =>
  v instanceof Date ? v : new Date(typeof v === "string" && v.length === 10 ? `${v}T12:00:00` : v);

/** "4 December 2026"; empty string for nothing / invalid. */
export function docDate(v?: string | number | Date | null): string {
  if (v === null || v === undefined || v === "") return "";
  const d = toDate(v);
  return isNaN(d.getTime()) ? String(v) : format(d, "d MMMM yyyy");
}

/** "4 December 2026, 14:05". */
export function docDateTime(v?: string | number | Date | null): string {
  if (v === null || v === undefined || v === "") return "";
  const d = toDate(v);
  return isNaN(d.getTime()) ? String(v) : format(d, "d MMMM yyyy, HH:mm");
}

/** 1234567.5 -> "1,234,567.50"; prefix e.g. "NGN " or "₦" when wanted. */
export function docMoney(v: unknown, prefix = ""): string {
  const n = Number(v ?? 0);
  if (!isFinite(n)) return String(v ?? "");
  const s = Math.abs(n).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${n < 0 ? "-" : ""}${prefix}${s}`;
}

/** 1234567 -> "1,234,567" (quantities, counts). */
export function docNumber(v: unknown): string {
  const n = Number(v ?? 0);
  return isFinite(n) ? n.toLocaleString("en-NG", { maximumFractionDigits: 2 }) : String(v ?? "");
}

/* ---------- class names for plain tables ---------- */

export const docTable = "w-full border-collapse text-[13px]";
export const docTh = "border border-black px-2 py-1 text-left align-bottom font-bold";
export const docThRight = "border border-black px-2 py-1 text-right align-bottom font-bold";
export const docTd = "border border-black px-2 py-1 align-top";
export const docTdRight = "border border-black px-2 py-1 text-right align-top tabular-nums";

/* ---------- toolbar (screen only) ---------- */

export function DocumentToolbar({
  onBack,
  backLabel = "Back",
  onPrint,
  printLabel = "Print",
  onDownload,
  downloadLabel = "Download PDF",
  children,
}: {
  onBack?: () => void;
  backLabel?: string;
  onPrint?: () => void;
  printLabel?: string;
  onDownload?: () => void;
  downloadLabel?: string;
  children?: ReactNode;
}) {
  const btn = "rounded border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 hover:bg-gray-50";
  return (
    <div className="mx-auto mb-4 flex max-w-[800px] flex-wrap items-center justify-between gap-2 print:hidden" data-html2canvas-ignore>
      <div>{onBack && <button type="button" className={btn} onClick={onBack}>{backLabel}</button>}</div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {onPrint && <button type="button" className={btn} onClick={onPrint}>{printLabel}</button>}
        {onDownload && (
          <button type="button" className="rounded bg-[#0C2957] px-3 py-1.5 text-sm text-white hover:bg-[#0C2957]/90" onClick={onDownload}>
            {downloadLabel}
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- page ---------- */

/** The white A4 sheet. `id` is handy for html2canvas captures. */
export function DocumentPage({
  children,
  id,
  wide,
  className = "",
}: {
  children: ReactNode;
  id?: string;
  /** landscape-ish width for wide tables (reports) */
  wide?: boolean;
  className?: string;
}) {
  return (
    <div
      id={id}
      className={`ahni-doc mx-auto w-full ${wide ? "max-w-[1100px]" : "max-w-[800px]"} border border-gray-200 bg-white px-10 py-8 text-[14px] leading-snug text-black print:max-w-full print:border-0 print:px-0 print:py-0 ${className}`}
      style={{ fontFamily: DOC_FONT }}
    >
      {children}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 14mm 12mm 16mm;
            @bottom-right {
              content: "Page " counter(page) " of " counter(pages);
              font-family: "Times New Roman", Times, serif;
              font-size: 9pt;
            }
          }
          body {
            background: #fff !important;
          }
          .ahni-doc {
            border: 0 !important;
            box-shadow: none !important;
            padding: 0 !important;
            max-width: 100% !important;
          }
          .ahni-doc table {
            page-break-inside: auto;
          }
          .ahni-doc tr,
          .ahni-doc .doc-keep {
            page-break-inside: avoid;
            break-inside: avoid;
          }
          .ahni-doc thead {
            display: table-header-group;
          }
          /* a document shown in a dialog: print only the dialog's document, not the page behind it */
          body:has(> [role="dialog"] .ahni-doc) > *:not([role="dialog"]) {
            display: none !important;
          }
          [role="dialog"]:has(.ahni-doc) {
            position: static !important;
            transform: none !important;
            max-width: 100% !important;
            max-height: none !important;
            overflow: visible !important;
            border: 0 !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
          [role="dialog"]:has(.ahni-doc) > :not(.ahni-doc):not(:has(.ahni-doc)) {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

/* ---------- header ---------- */

export function DocumentHeader({
  title,
  subtitle,
  reference,
  referenceLabel = "Ref",
  date,
  dateLabel = "Date",
  meta,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  reference?: ReactNode;
  referenceLabel?: string;
  date?: string | number | Date | null;
  dateLabel?: string;
  /** extra label/value pairs shown under the reference (e.g. FCO, Budget line) */
  meta?: [ReactNode, ReactNode][];
}) {
  const rightRows: [ReactNode, ReactNode][] = [
    ...(reference ? ([[referenceLabel, reference]] as [ReactNode, ReactNode][]) : []),
    ...(date ? ([[dateLabel, docDate(date)]] as [ReactNode, ReactNode][]) : []),
    ...(meta || []),
  ];
  return (
    <header className="mb-5">
      <div className="flex items-start justify-between gap-6">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={(logoPng as any).src || (logoPng as any)} alt="AHNi" width={130} />
          <p className="mt-2 text-[13px] font-bold">{AHNI_NAME}</p>
          <p className="text-[12px]">{AHNI_ADDRESS}</p>
        </div>
        {rightRows.length > 0 && (
          <dl className="grid shrink-0 grid-cols-[auto_auto] gap-x-2 gap-y-0.5 pt-2 text-[13px]">
            {rightRows.map(([k, v], i) => (
              <div key={i} className="contents">
                <dt className="font-bold">{k}:</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div className="mt-5 border-b border-black pb-2 text-center">
        <h1 className="text-[17px] font-bold uppercase tracking-wide">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[13px]">{subtitle}</p>}
      </div>
    </header>
  );
}

/* ---------- sections and fields ---------- */
// (divs, not <section>: globals.css zeroes section margins in print)

export function DocSection({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`mt-5 ${className}`}>
      {title && <h2 className="mb-1.5 text-[14px] font-bold uppercase">{title}</h2>}
      {children}
    </div>
  );
}

/** Label / value pairs in a thin bordered grid, `columns` pairs per row (1 or 2). */
export function DocFields({ rows, columns = 2 }: { rows: [ReactNode, ReactNode][]; columns?: 1 | 2 }) {
  const visible = rows.filter(Boolean);
  const grouped: [ReactNode, ReactNode][][] = [];
  for (let i = 0; i < visible.length; i += columns) grouped.push(visible.slice(i, i + columns));
  return (
    <table className={docTable}>
      <tbody>
        {grouped.map((pairs, r) => (
          <tr key={r}>
            {pairs.map(([k, v], c) => (
              <FieldCells key={c} label={k} value={v} span={columns === 2 && pairs.length === 1 ? 3 : 1} />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function FieldCells({ label, value, span }: { label: ReactNode; value: ReactNode; span: number }) {
  return (
    <>
      <th className="w-[22%] border border-black px-2 py-1 text-left align-top font-bold">{label}</th>
      <td colSpan={span} className="border border-black px-2 py-1 align-top">
        {value === null || value === undefined || value === "" ? "-" : value}
      </td>
    </>
  );
}

/** A bordered free-text box (purpose, justification, comments). */
export function DocTextBlock({ label, children, minHeight = 48 }: { label?: ReactNode; children: ReactNode; minHeight?: number }) {
  return (
    <div className="doc-keep mt-3">
      {label && <p className="mb-1 font-bold">{label}</p>}
      <div className="whitespace-pre-wrap border border-black px-2 py-1.5" style={{ minHeight }}>
        {children === null || children === undefined || children === "" ? "-" : children}
      </div>
    </div>
  );
}

/** "Amount in words" line. */
export function AmountInWords({ children, label = "Amount in words" }: { children: ReactNode; label?: string }) {
  return (
    <p className="mt-2 border border-black px-2 py-1.5">
      <span className="font-bold">{label}: </span>
      <span className="italic">{children || "-"}</span>
    </p>
  );
}

/* ---------- signatures ---------- */

export type Signatory = {
  /** role in the approval chain, e.g. "Prepared by" */
  label: ReactNode;
  name?: ReactNode;
  position?: ReactNode;
  date?: string | Date | null;
  /** approved / signed in the ERP */
  done?: boolean;
  /** what to show in the sign line when done (default "Approved in AHNi ERP") */
  doneText?: ReactNode;
  /** comment under the box */
  note?: ReactNode;
};

/** Boxes A, B, C... each with the role, name, position, signed state and date. */
export function SignatureBlock({ signatories, title, columns = 2 }: { signatories: Signatory[]; title?: ReactNode; columns?: 1 | 2 | 3 }) {
  if (!signatories.length) return null;
  const grid = columns === 1 ? "grid-cols-1" : columns === 3 ? "grid-cols-3" : "grid-cols-2";
  return (
    <div className="doc-keep mt-6">
      {title && <h2 className="mb-1.5 text-[14px] font-bold uppercase">{title}</h2>}
      <div className={`grid ${grid} border-l border-t border-black`}>
        {signatories.map((s, i) => (
          <div key={i} className="doc-keep border-b border-r border-black px-2 py-2 text-[13px]">
            <p className="font-bold">{String.fromCharCode(65 + i)}. {s.label}</p>
            <p className="mt-1.5">Name: {s.name ? <span className="font-semibold">{s.name}</span> : <BlankLine />}</p>
            {s.position !== undefined && <p>Position: {s.position || <BlankLine />}</p>}
            {/* "signed" only when the step is done in the ERP; otherwise a blank line to sign on paper */}
            <p>Signed: {s.done ? <span className="italic">{s.doneText ?? "Approved in AHNi ERP"}</span> : <BlankLine />}</p>
            <p>Date: {s.done && docDate(s.date) ? docDate(s.date) : <BlankLine />}</p>
            {s.note && <p className="mt-1 text-[12px] italic">{s.note}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function BlankLine() {
  return <span className="inline-block w-40 border-b border-black align-bottom">{"\u00a0"}</span>;
}

/* ---------- footer ---------- */

export function DocumentFooter({ note }: { note?: ReactNode }) {
  return (
    <footer className="mt-8 border-t border-black pt-1.5 text-[11px]">
      {note && <p>{note}</p>}
      <p>Generated from AHNi ERP on {docDate(new Date())}.</p>
    </footer>
  );
}
