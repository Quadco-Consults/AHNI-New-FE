"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { format } from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileImage,
  FileSpreadsheet,
  FileText,
  File as FileIcon,
  Minus,
  Plus,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PdfPages = dynamic(() => import("@/components/documents/PdfPages"), { ssr: false });

export type ViewerDocument = {
  id?: string;
  url: string;
  name: string;
  documentType?: string;
  uploadedBy?: string;
  uploadedAt?: string | Date;
};

export type DocumentKind = "pdf" | "image" | "sheet" | "other";

/** File name from a URL, without the query string. */
export function fileNameOf(url: string): string {
  try {
    const path = new URL(url).pathname;
    return decodeURIComponent(path.substring(path.lastIndexOf("/") + 1));
  } catch {
    const clean = (url || "").split("?")[0];
    return clean.substring(clean.lastIndexOf("/") + 1);
  }
}

export function extensionOf(url: string): string {
  const name = fileNameOf(url);
  return name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
}

export function kindOf(url: string): DocumentKind {
  const ext = extensionOf(url);
  if (ext === "pdf") return "pdf";
  if (["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"].includes(ext)) return "image";
  if (["xlsx", "xls", "csv"].includes(ext)) return "sheet";
  return "other";
}

export function KindIcon({ url, className }: { url: string; className?: string }) {
  const kind = kindOf(url);
  const Icon = kind === "pdf" ? FileText : kind === "image" ? FileImage : kind === "sheet" ? FileSpreadsheet : FileIcon;
  return <Icon className={className} />;
}

function formatDate(value?: string | Date) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return isNaN(d.getTime()) ? null : format(d, "d MMM yyyy");
}

const ZOOM_STEPS = [50, 75, 100, 125, 150, 200];
const PDF_BASE_WIDTH = 760;

/** Spreadsheet (xlsx / xls / csv) as a table: first sheet, first 500 rows. */
function SheetTable({ url, onFail }: { url: string; onFail: () => void }) {
  const [rows, setRows] = useState<unknown[][] | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [sheet, setSheet] = useState(0);
  const [workbook, setWorkbook] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(String(res.status));
        const buf = await res.arrayBuffer();
        const XLSX = await import("xlsx");
        const wb = XLSX.read(buf, { type: "array" });
        if (cancelled) return;
        setWorkbook(wb);
        setSheetNames(wb.SheetNames);
      } catch {
        if (!cancelled) onFail();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url, onFail]);

  useEffect(() => {
    if (!workbook) return;
    (async () => {
      const XLSX = await import("xlsx");
      const ws = workbook.Sheets[workbook.SheetNames[sheet]];
      setRows(XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false, defval: "" }) as unknown[][]);
    })();
  }, [workbook, sheet]);

  if (!rows) return <p className="p-10 text-center text-sm text-gray-500">Opening the spreadsheet...</p>;
  const shown = rows.slice(0, 500);
  const width = Math.max(0, ...shown.map((r) => r.length));

  return (
    <div className="flex h-full flex-col">
      {sheetNames.length > 1 && (
        <div className="flex gap-1 border-b bg-white px-3 pt-2">
          {sheetNames.map((n, i) => (
            <button
              key={n}
              type="button"
              onClick={() => setSheet(i)}
              className={cn(
                "rounded-t-md border border-b-0 px-3 py-1 text-xs",
                i === sheet ? "bg-[#0C2957] text-white" : "bg-gray-50 text-gray-700 hover:bg-gray-100"
              )}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      <div className="overflow-auto bg-white">
        <table className="min-w-full border-collapse text-xs">
          <tbody>
            {shown.map((r, i) => (
              <tr key={i} className={i === 0 ? "bg-gray-100 font-semibold" : "even:bg-gray-50"}>
                <td className="sticky left-0 border bg-gray-100 px-2 py-1 text-right text-gray-400">{i + 1}</td>
                {Array.from({ length: width }, (_, j) => (
                  <td key={j} className="whitespace-nowrap border px-2 py-1 text-gray-800">
                    {String(r[j] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > 500 && (
          <p className="p-3 text-center text-xs text-gray-500">
            Showing the first 500 of {rows.length} rows. Download the file to see all of it.
          </p>
        )}
      </div>
    </div>
  );
}

function DownloadCard({ doc, message }: { doc: ViewerDocument; message: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-10 text-center">
      <KindIcon url={doc.url} className="h-20 w-20 text-gray-300" />
      <p className="max-w-sm text-sm text-gray-600">{message}</p>
      <div className="flex gap-2">
        <Button asChild className="bg-[#0C2957] hover:bg-[#0C2957]/90">
          <a href={doc.url} download target="_blank" rel="noopener noreferrer">
            <Download className="mr-2 h-4 w-4" /> Download
          </a>
        </Button>
        <Button asChild variant="outline">
          <a href={doc.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="mr-2 h-4 w-4" /> Open in new tab
          </a>
        </Button>
      </div>
    </div>
  );
}

type Props = {
  documents: ViewerDocument[];
  initialIndex?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * The one document viewer: opens uploaded files in place. PDFs page by page, images with zoom,
 * spreadsheets as a table, anything else as a download card. With several documents, a list on the
 * left and Prev / Next (or the arrow keys) move between them.
 */
export default function DocumentViewer({ documents, initialIndex = 0, open, onOpenChange }: Props) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(100);
  const [pages, setPages] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (open) setIndex(Math.min(Math.max(initialIndex, 0), Math.max(documents.length - 1, 0)));
  }, [open, initialIndex, documents.length]);

  // a new document starts at 100% with its own page count
  useEffect(() => {
    setZoom(100);
    setPages(null);
    setFailed(false);
  }, [index, open]);

  const count = documents.length;
  const go = useCallback((step: number) => setIndex((i) => Math.min(Math.max(i + step, 0), count - 1)), [count]);

  useEffect(() => {
    if (!open || count < 2) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, count, go]);

  const onSheetFail = useCallback(() => setFailed(true), []);

  const doc = documents[index];
  if (!doc) return null;

  const kind = kindOf(doc.url);
  const zoomable = (kind === "pdf" && !failed) || kind === "image";
  const zoomStep = (dir: 1 | -1) => {
    const i = ZOOM_STEPS.indexOf(zoom);
    const next = ZOOM_STEPS[Math.min(Math.max((i === -1 ? 2 : i) + dir, 0), ZOOM_STEPS.length - 1)];
    setZoom(next);
  };

  const fileName = doc.name || fileNameOf(doc.url);
  const meta = [
    extensionOf(doc.url).toUpperCase() || null,
    kind === "pdf" && pages ? `${pages} page${pages > 1 ? "s" : ""}` : null,
    doc.uploadedBy ? `Uploaded by ${doc.uploadedBy}` : null,
    formatDate(doc.uploadedAt),
  ].filter(Boolean);

  let body: React.ReactNode;
  if (kind === "pdf" && !failed) {
    body = (
      <PdfPages
        key={doc.url}
        url={doc.url}
        width={Math.round((PDF_BASE_WIDTH * zoom) / 100)}
        onLoad={setPages}
        onError={() => setFailed(true)}
      />
    );
  } else if (kind === "pdf") {
    // the page renderer could not read it (e.g. the file host blocks it): let the browser try
    body = <iframe key={doc.url} src={doc.url} title={fileName} className="h-full min-h-[70vh] w-full border-0" />;
  } else if (kind === "image") {
    body = (
      <div className="flex min-h-full items-start justify-center p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={doc.url}
          src={doc.url}
          alt={fileName}
          style={{ width: zoom === 100 ? undefined : `${zoom}%`, maxWidth: zoom === 100 ? "100%" : "none" }}
          className="object-contain shadow"
        />
      </div>
    );
  } else if (kind === "sheet" && !failed) {
    body = <SheetTable key={doc.url} url={doc.url} onFail={onSheetFail} />;
  } else if (kind === "sheet") {
    body = <DownloadCard doc={doc} message="This spreadsheet can't be shown here. Download it to open it in Excel." />;
  } else {
    body = <DownloadCard doc={doc} message="A preview isn't available for this type of file. Download it to open it." />;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[92vh] max-w-[min(1200px,95vw)] flex-col gap-0 overflow-hidden p-0">
        {/* Header */}
        <div className="flex items-start gap-3 border-b px-5 py-3 pr-12">
          <KindIcon url={doc.url} className="mt-0.5 h-5 w-5 shrink-0 text-[#0C2957]" />
          <div className="min-w-0">
            <DialogTitle className="truncate text-base font-semibold text-gray-900" title={fileName}>
              {doc.documentType ? `${doc.documentType} · ` : ""}
              {fileName}
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">{meta.join(" · ") || "Document"}</DialogDescription>
          </div>
        </div>

        {/* Body */}
        <div className="flex min-h-0 flex-1">
          {count > 1 && (
            <ul className="w-64 shrink-0 space-y-1 overflow-y-auto border-r bg-gray-50 p-2" role="listbox" aria-label="Documents">
              {documents.map((d, i) => (
                <li key={d.id ?? `${d.url}-${i}`}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={i === index}
                    onClick={() => setIndex(i)}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors",
                      i === index
                        ? "border-[#0C2957] bg-[#0C2957] text-white"
                        : "border-gray-200 bg-white text-gray-800 hover:border-gray-400"
                    )}
                  >
                    <KindIcon url={d.url} className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium leading-snug">
                        {i + 1}. {d.name || fileNameOf(d.url)}
                      </span>
                      {d.documentType && (
                        <span className={cn("block truncate text-xs", i === index ? "text-white/80" : "text-gray-500")}>
                          {d.documentType}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="min-w-0 flex-1 overflow-auto bg-gray-100">{body}</div>
        </div>

        {/* Footer: always the same buttons in the same order */}
        <div className="flex flex-wrap items-center gap-2 border-t bg-white px-4 py-2.5">
          <div className="flex items-center gap-1">
            <Button type="button" variant="outline" size="sm" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous document">
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <span className="min-w-[56px] text-center text-sm tabular-nums text-gray-600">
              {index + 1} / {count}
            </span>
            <Button type="button" variant="outline" size="sm" onClick={() => go(1)} disabled={index >= count - 1} aria-label="Next document">
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="ml-2 flex items-center gap-1">
            <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={() => zoomStep(-1)} disabled={!zoomable || zoom === ZOOM_STEPS[0]} aria-label="Zoom out">
              <Minus className="h-4 w-4" />
            </Button>
            <span className="min-w-[48px] text-center text-sm tabular-nums text-gray-600">{zoomable ? `${zoom}%` : "—"}</span>
            <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={() => zoomStep(1)} disabled={!zoomable || zoom === ZOOM_STEPS[ZOOM_STEPS.length - 1]} aria-label="Zoom in">
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Button asChild size="sm" className="bg-[#0C2957] hover:bg-[#0C2957]/90">
              <a href={doc.url} download target="_blank" rel="noopener noreferrer">
                <Download className="mr-1.5 h-4 w-4" /> Download
              </a>
            </Button>
            <Button asChild size="sm" variant="outline">
              <a href={doc.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-1.5 h-4 w-4" /> Open in new tab
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
