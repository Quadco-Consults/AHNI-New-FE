"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Download, Eye, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import DocumentViewer, { KindIcon, ViewerDocument, extensionOf, fileNameOf } from "./DocumentViewer";

type Props = {
  document: ViewerDocument;
  /** All documents of the same record, so the viewer can page through them. Must include `document`. */
  siblings?: ViewerDocument[];
  /** Shows a Delete button (with confirmation) when given. */
  onDelete?: () => void;
  deleting?: boolean;
};

function formatDate(value?: string | Date) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return isNaN(d.getTime()) ? null : format(d, "d MMM yyyy");
}

/**
 * The one attachment card: type icon, document type, file name, who uploaded it and when, then
 * View / Download / Delete. View opens the DocumentViewer.
 */
export default function AttachmentCard({ document: doc, siblings, onDelete, deleting }: Props) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const list = siblings && siblings.length ? siblings : [doc];
  const startAt = Math.max(
    0,
    list.findIndex((d) => (doc.id && d.id ? d.id === doc.id : d.url === doc.url))
  );
  const fileName = fileNameOf(doc.url);
  const title = doc.name || fileName;
  const uploaded = [doc.uploadedBy, formatDate(doc.uploadedAt)].filter(Boolean).join(" · ");

  return (
    <>
      <div className="flex h-fit w-full flex-col overflow-hidden rounded-2xl border bg-white">
        <button
          type="button"
          onClick={() => setViewerOpen(true)}
          className="flex h-40 w-full items-center justify-center bg-gray-50 transition-colors hover:bg-gray-100"
          title={`View ${fileName}`}
        >
          <KindIcon url={doc.url} className="h-16 w-16 text-[#0C2957]/70" />
        </button>

        <div className="space-y-1 p-4">
          {doc.documentType && (
            <p className="line-clamp-1 text-xs font-medium uppercase tracking-wide text-gray-500">{doc.documentType}</p>
          )}
          <p className="line-clamp-1 text-sm font-semibold text-gray-900" title={title}>
            {title}
          </p>
          <p className="line-clamp-1 text-xs text-gray-500" title={fileName}>
            {extensionOf(doc.url).toUpperCase() || "File"} · {fileName}
          </p>
          {uploaded && <p className="text-xs text-gray-500">Uploaded {uploaded}</p>}
        </div>

        <div className="mt-auto flex items-center gap-2 border-t px-4 py-3">
          <Button type="button" size="sm" className="bg-[#0C2957] hover:bg-[#0C2957]/90" onClick={() => setViewerOpen(true)}>
            <Eye className="mr-1.5 h-4 w-4" /> View
          </Button>
          <Button asChild type="button" size="sm" variant="outline">
            <a href={doc.url} download target="_blank" rel="noopener noreferrer">
              <Download className="mr-1.5 h-4 w-4" /> Download
            </a>
          </Button>
          {onDelete && (
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="ml-auto h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={() => setConfirmOpen(true)}
              aria-label="Delete document"
              title="Delete document"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <DocumentViewer documents={list} initialIndex={startAt} open={viewerOpen} onOpenChange={setViewerOpen} />

      {onDelete && (
        <ConfirmationDialog
          open={confirmOpen}
          title="Are you sure you want to delete this file?"
          onCancel={() => setConfirmOpen(false)}
          onOk={() => {
            onDelete();
            setConfirmOpen(false);
          }}
          loading={deleting}
        />
      )}
    </>
  );
}
