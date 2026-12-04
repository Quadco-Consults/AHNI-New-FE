"use client";

import { useState } from "react";
import { Document, Page } from "react-pdf";
import "@/utils/pdfConfig";

/** Renders every page of a PDF in the page itself (works whatever PDF viewer the browser has). */
export default function PdfPages({ url, width = 720 }: { url: string; width?: number }) {
  const [pages, setPages] = useState(0);
  return (
    <Document
      file={url}
      onLoadSuccess={({ numPages }) => setPages(numPages)}
      loading={<p className="p-10 text-center text-sm text-gray-500">Opening the document...</p>}
      error={
        <p className="p-10 text-center text-sm text-gray-600">
          This PDF can&apos;t be shown here.{" "}
          <a href={url} target="_blank" rel="noreferrer" className="font-medium text-[#FD4A36] underline">Open it in a new tab</a>
        </p>
      }
      className="flex flex-col items-center gap-4 bg-gray-100 py-4"
    >
      {Array.from({ length: pages }, (_, i) => (
        <Page key={i} pageNumber={i + 1} width={width} className="shadow" renderAnnotationLayer={false} renderTextLayer={false} />
      ))}
    </Document>
  );
}
