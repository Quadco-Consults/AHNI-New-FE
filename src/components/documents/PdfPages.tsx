"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page } from "react-pdf";
import "@/utils/pdfConfig";

type Props = {
  url: string;
  width?: number;
  /** Called with the page count once the PDF has loaded. */
  onLoad?: (numPages: number) => void;
  /** Called when the PDF cannot be loaded. When given, the built-in error message is not shown. */
  onError?: () => void;
};

/** A4 portrait: height = width x 1.414. Used to size a page before it is drawn. */
const PAGE_RATIO = 1.414;

/**
 * One page that is only drawn when it comes near the visible area, and dropped again when it is far
 * away. Drawing every page of a long PDF at once froze the browser.
 */
function LazyPage({ pageNumber, width }: { pageNumber: number; width: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(pageNumber <= 2);
  const [height, setHeight] = useState(Math.round(width * PAGE_RATIO));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setNear(entry.isIntersecting),
      { rootMargin: "1200px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ width, minHeight: height }} className="bg-white shadow">
      {near ? (
        <Page
          pageNumber={pageNumber}
          width={width}
          devicePixelRatio={Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2)}
          renderAnnotationLayer={false}
          renderTextLayer={false}
          onLoadSuccess={(page) => setHeight(Math.round((width * page.originalHeight) / page.originalWidth))}
          loading={<div style={{ height }} />}
        />
      ) : null}
    </div>
  );
}

/** Renders the pages of a PDF in the page itself (works whatever PDF viewer the browser has). */
export default function PdfPages({ url, width = 720, onLoad, onError }: Props) {
  const [pages, setPages] = useState(0);
  return (
    <Document
      file={url}
      onLoadSuccess={({ numPages }) => {
        setPages(numPages);
        onLoad?.(numPages);
      }}
      onLoadError={() => onError?.()}
      loading={<p className="p-10 text-center text-sm text-gray-500">Opening the document...</p>}
      error={
        onError ? null : (
          <p className="p-10 text-center text-sm text-gray-600">
            This PDF can&apos;t be shown here.{" "}
            <a href={url} target="_blank" rel="noreferrer" className="font-medium text-[#FD4A36] underline">Open it in a new tab</a>
          </p>
        )
      }
      className="flex flex-col items-center gap-4 bg-gray-100 py-4"
    >
      {Array.from({ length: pages }, (_, i) => (
        <LazyPage key={i} pageNumber={i + 1} width={width} />
      ))}
    </Document>
  );
}
