"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Trash2, Upload as UploadIcon, ExternalLink } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/**
 * Supporting documents for a payment request.
 *
 * Documents AHNi already holds for the order (goods received notes, the supplier's invoice and
 * delivery notes, job completion reports) are attached automatically; staff can add more files.
 */

export const DOCUMENT_TYPES = [
  { value: "INVOICE", label: "Invoice" },
  { value: "DELIVERY_NOTE", label: "Delivery note / waybill" },
  { value: "COMPLETION_CERTIFICATE", label: "Job completion certificate" },
  { value: "RECEIPT", label: "Receipt" },
  { value: "OTHER", label: "Other" },
];

export type PendingFile = { file: File; document_type: string; title: string };

type DocRow = {
  id?: string;
  source?: "SYSTEM" | "UPLOADED";
  source_key?: string;
  document_type: string;
  document_type_display: string;
  title: string;
  reference?: string;
  url: string;
  record_link: string;
  uploaded_by?: string | null;
};

const BASE = "/admins/payments/requests/";
export const apiError = (e: any, fallback: string) =>
  e?.response?.data?.message || e?.response?.data?.error || e?.message || fallback;

/** Upload the chosen files to a saved payment request. */
export async function uploadPaymentRequestFiles(requestId: string, files: PendingFile[]) {
  if (!files.length) return;
  const fd = new FormData();
  files.forEach((p) => {
    fd.append("files", p.file);
    fd.append("document_types", p.document_type);
    fd.append("titles", p.title || p.file.name);
  });
  await AxiosWithToken.post(`${BASE}${requestId}/documents/`, fd, { headers: { "Content-Type": "multipart/form-data" } });
}

function DocList({ rows, onRemove, removing }: { rows: DocRow[]; onRemove?: (r: DocRow) => void; removing?: string }) {
  return (
    <ul className="divide-y divide-gray-200 rounded-md border border-gray-200">
      {rows.map((r) => (
        <li key={r.id || r.source_key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
          <div className="flex min-w-0 items-start gap-3">
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
            <div className="min-w-0">
              <p className="font-medium text-gray-900">{r.title}</p>
              <p className="text-xs text-gray-500">
                {r.document_type_display}
                {r.source === "UPLOADED" && r.uploaded_by ? ` · uploaded by ${r.uploaded_by}` : ""}
                {r.source === "SYSTEM" || (!r.source && r.source_key) ? " · from the system" : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {r.url ? (
              <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[#FD4A36] hover:underline">
                View file <ExternalLink className="h-3 w-3" />
              </a>
            ) : r.record_link ? (
              <Link href={r.record_link} target="_blank" className="inline-flex items-center gap-1 text-xs font-medium text-[#FD4A36] hover:underline">
                Open record <ExternalLink className="h-3 w-3" />
              </Link>
            ) : null}
            {onRemove && r.source === "UPLOADED" && (
              <Button type="button" variant="ghost" size="sm" disabled={removing === r.id} onClick={() => onRemove(r)} aria-label="Remove document">
                <Trash2 className="h-4 w-4 text-gray-500" />
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Choose extra files, with a type for each (used before the request is saved, and on a saved one). */
export function PendingFilesEditor({ value, onChange }: { value: PendingFile[]; onChange: (v: PendingFile[]) => void }) {
  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <ul className="divide-y divide-gray-200 rounded-md border border-gray-200">
          {value.map((p, i) => (
            <li key={`${p.file.name}-${i}`} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
              <span className="min-w-0 flex-1 truncate font-medium">{p.file.name}</span>
              <select
                aria-label={`Type of ${p.file.name}`}
                className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm"
                value={p.document_type}
                onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, document_type: e.target.value } : x)))}
              >
                {DOCUMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <Button type="button" variant="ghost" size="sm" aria-label={`Remove ${p.file.name}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4 text-gray-500" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#fff1ef] px-4 py-2.5 text-sm font-medium text-[#FD4A36] hover:bg-[#ffe4df]">
        <UploadIcon className="h-4 w-4" />
        Add files
        <input
          type="file"
          multiple
          className="sr-only"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            const guess = (n: string) => (/inv/i.test(n) ? "INVOICE" : /(waybill|delivery|dn[-_ ])/i.test(n) ? "DELIVERY_NOTE" : /(complet|certif)/i.test(n) ? "COMPLETION_CERTIFICATE" : /receipt/i.test(n) ? "RECEIPT" : "OTHER");
            onChange([...value, ...files.map((f) => ({ file: f, document_type: guess(f.name), title: f.name }))]);
            e.target.value = "";
          }}
        />
      </label>
    </div>
  );
}

/** Before the request exists: what is on file for the purchase order (attached automatically). */
export function OnFileForOrder({ purchaseOrderId }: { purchaseOrderId?: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["payment-request-available-documents", purchaseOrderId],
    queryFn: async () => (await AxiosWithToken.get(`${BASE}available-documents/`, { params: { purchase_order: purchaseOrderId } })).data,
    enabled: !!purchaseOrderId,
  });
  const rows: DocRow[] = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
  if (!purchaseOrderId) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-gray-900">Already on the system</h2>
      <p className="text-xs text-gray-500">These are attached to the payment request automatically. Add anything else below.</p>
      {isLoading ? (
        <p className="text-sm text-gray-500">Looking for documents...</p>
      ) : rows.length ? (
        <DocList rows={rows} />
      ) : (
        <p className="rounded-md border border-dashed border-gray-300 px-4 py-3 text-sm text-gray-600">
          No invoice, delivery note or completion certificate is on file for this order yet. Please upload them below.
        </p>
      )}
    </section>
  );
}

export const useOnFileCount = (purchaseOrderId?: string) => {
  const { data } = useQuery({
    queryKey: ["payment-request-available-documents", purchaseOrderId],
    queryFn: async () => (await AxiosWithToken.get(`${BASE}available-documents/`, { params: { purchase_order: purchaseOrderId } })).data,
    enabled: !!purchaseOrderId,
  });
  const rows = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
  return rows.length as number;
};

/** On a saved payment request: all its documents, with upload and remove. */
export function PaymentRequestDocumentsCard({ requestId, canAdd = true }: { requestId: string; canAdd?: boolean }) {
  const qc = useQueryClient();
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string>();
  const key = ["payment-request-documents", requestId];
  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => (await AxiosWithToken.get(`${BASE}${requestId}/documents/`)).data,
    enabled: !!requestId,
  });
  const rows: DocRow[] = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  const upload = async () => {
    setBusy(true);
    try {
      await uploadPaymentRequestFiles(requestId, pending);
      setPending([]);
      toast.success("Documents added.");
      await qc.invalidateQueries({ queryKey: key });
    } catch (e) {
      toast.error(apiError(e, "The documents could not be uploaded."));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (r: DocRow) => {
    if (!r.id) return;
    setRemoving(r.id);
    try {
      await AxiosWithToken.delete(`${BASE}${requestId}/documents/${r.id}/`);
      await qc.invalidateQueries({ queryKey: key });
    } catch (e) {
      toast.error(apiError(e, "The document could not be removed."));
    } finally {
      setRemoving(undefined);
    }
  };

  return (
    <section className="space-y-3 rounded-lg border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900">Supporting documents</h2>
        <Badge variant="secondary">{rows.length}</Badge>
      </div>
      {isLoading ? (
        <p className="text-sm text-gray-500">Loading documents...</p>
      ) : rows.length ? (
        <DocList rows={rows} onRemove={canAdd ? remove : undefined} removing={removing} />
      ) : (
        <p className="text-sm text-gray-600">No documents yet.</p>
      )}
      {canAdd && (
        <div className="space-y-3 border-t border-gray-100 pt-3">
          <PendingFilesEditor value={pending} onChange={setPending} />
          {pending.length > 0 && (
            <Button type="button" onClick={upload} disabled={busy}>
              {busy ? "Uploading..." : `Upload ${pending.length} file${pending.length > 1 ? "s" : ""}`}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
