"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ExternalLink, FileText, FileImage, ClipboardList } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import GrnForm, { GrnFormData } from "@/components/documents/GrnForm";
import { LoadingSpinner } from "@/components/Loading";
import { cn } from "@/lib/utils";
import dynamic from "next/dynamic";

const PdfPages = dynamic(() => import("@/components/documents/PdfPages"), { ssr: false });

type Doc = {
  id: string;
  source_key?: string;
  document_type: string;
  document_type_display: string;
  title: string;
  url: string;
  record_link: string;
};

const grnId = (d: Doc) => (d.source_key?.startsWith("grn:") ? d.source_key.slice(4) : null);
const kindOf = (d: Doc): "grn" | "pdf" | "image" | "file" | "none" => {
  if (grnId(d)) return "grn";
  const u = (d.url || "").toLowerCase().split("?")[0];
  if (!u) return "none";
  if (u.endsWith(".pdf")) return "pdf";
  if (/\.(png|jpe?g|gif|webp)$/.test(u)) return "image";
  return "file";
};
const fetchGrnForm = async (id: string) => {
  const res = (await AxiosWithToken.get(`/admins/inventory/good-receive-notes/${id}/form/`)).data;
  return (res?.data ?? res) as GrnFormData;
};

function GrnPreview({ id }: { id: string }) {
  const { data, isLoading, error } = useQuery({ queryKey: ["grn-form", id], queryFn: () => fetchGrnForm(id) });
  if (isLoading) return <div className="flex justify-center py-16"><LoadingSpinner /></div>;
  if (error || !data?.serial_number) return <p className="p-6 text-sm text-gray-600">This goods received note could not be loaded.</p>;
  return <GrnForm data={data} />;
}

/**
 * The documents behind a payment request, shown after the Payment Request Form: pick one on the left
 * and read it on the right. Goods received notes appear as AHNi's GRN form; PDFs and images open in
 * place. On print, the GRN forms follow the request on their own pages.
 */
export default function PaymentRequestDocumentViewer({ documents }: { documents: Doc[] }) {
  const [selectedId, setSelectedId] = useState<string>();
  useEffect(() => {
    if (!selectedId && documents.length) setSelectedId(documents[0].id);
  }, [documents, selectedId]);
  const selected = documents.find((d) => d.id === selectedId);
  const grnDocs = useMemo(() => documents.filter((d) => grnId(d)), [documents]);
  const printForms = useQueries({
    queries: grnDocs.map((d) => ({ queryKey: ["grn-form", grnId(d) as string], queryFn: () => fetchGrnForm(grnId(d) as string) })),
  });

  if (!documents.length) return null;
  const icon = (d: Doc) => {
    const k = kindOf(d);
    const cls = "h-4 w-4 shrink-0";
    return k === "grn" ? <ClipboardList className={cls} /> : k === "image" ? <FileImage className={cls} /> : <FileText className={cls} />;
  };

  return (
    <>
      {/* On screen: list + preview */}
      <section className="mx-auto mt-8 max-w-[1100px] print:hidden" aria-label="Supporting documents">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Supporting documents</h2>
          <p className="text-sm text-gray-500">{documents.length} document{documents.length > 1 ? "s" : ""} follow this payment request</p>
        </div>
        <div className="grid gap-4 md:grid-cols-[280px_1fr]">
          <ul className="space-y-1" role="listbox" aria-label="Choose a document">
            {documents.map((d, i) => (
              <li key={d.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={d.id === selectedId}
                  onClick={() => setSelectedId(d.id)}
                  className={cn(
                    "flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors",
                    d.id === selectedId ? "border-[#0C2957] bg-[#0C2957] text-white" : "border-gray-200 bg-white text-gray-800 hover:border-gray-400"
                  )}
                >
                  <span className="mt-0.5">{icon(d)}</span>
                  <span className="min-w-0">
                    <span className="block font-medium leading-snug">{i + 1}. {d.title}</span>
                    <span className={cn("block text-xs", d.id === selectedId ? "text-white/80" : "text-gray-500")}>{d.document_type_display}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="min-h-[520px] overflow-hidden rounded-md border border-gray-200 bg-gray-50">
            {selected && (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-4 py-2">
                  <p className="truncate text-sm font-medium text-gray-900">{selected.title}</p>
                  {(selected.url || selected.record_link) && (
                    <a
                      href={selected.url || selected.record_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[#FD4A36] hover:underline"
                    >
                      Open in new tab <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                <div className="bg-white">
                  {kindOf(selected) === "grn" && <GrnPreview id={grnId(selected) as string} />}
                  {kindOf(selected) === "pdf" && <div className="max-h-[820px] overflow-y-auto"><PdfPages url={selected.url} width={700} /></div>}
                  {kindOf(selected) === "image" && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selected.url} alt={selected.title} className="mx-auto max-h-[760px] w-auto p-4" />
                  )}
                  {kindOf(selected) === "file" && (
                    <div className="p-10 text-center text-sm text-gray-600">
                      This file can&apos;t be previewed here.{" "}
                      <a href={selected.url} target="_blank" rel="noreferrer" className="font-medium text-[#FD4A36] underline">Open the file</a>
                    </div>
                  )}
                  {kindOf(selected) === "none" && <p className="p-10 text-center text-sm text-gray-600">No file is attached to this record.</p>}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* On print: the GRN forms follow the request, one per page */}
      <div className="hidden print:block">
        {printForms.map((q, i) =>
          q.data?.serial_number ? (
            <div key={grnDocs[i].id} className="break-before-page">
              <GrnForm data={q.data} />
            </div>
          ) : null
        )}
      </div>
    </>
  );
}
