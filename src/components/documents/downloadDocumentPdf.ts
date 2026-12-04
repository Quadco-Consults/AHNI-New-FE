"use client";

/**
 * Save a rendered AHNi document (a <DocumentPage>) as a PDF.
 *
 * This opens the browser's print dialog on the document's print layout (A4, the shell's
 * @page margins and "Page X of Y", screen-only parts hidden, rows kept whole across pages),
 * with the file name filled in, so "Save as PDF" gives exactly the printed document.
 * (Capturing the page as an image with html2canvas drew text below its table lines and cut
 * pages through rows, so it is not used for documents.)
 */
export async function downloadDocumentPdf(element: HTMLElement | null, fileName: string) {
  if (!element) throw new Error("Document not found on the page");
  const previous = document.title;
  // Chrome, Edge and Safari offer the page title as the PDF file name
  document.title = fileName.replace(/\.pdf$/i, "");
  const restore = () => {
    document.title = previous;
    window.removeEventListener("afterprint", restore);
  };
  window.addEventListener("afterprint", restore);
  window.print();
  // some browsers return from print() before afterprint fires; make sure the title comes back
  setTimeout(restore, 1000);
}
