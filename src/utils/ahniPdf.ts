/**
 * AHNI-branded PDF documents (same look as the PO, GRN and Vehicle Request forms):
 * a bordered header with the AHNI logo, "ACHIEVING HEALTH NIGERIA INITIATIVE",
 * the form title and a Ref / date block, then bordered tables with light-blue
 * label cells, and a footer with the page number.
 *
 *   const doc = await AhniPdf.create({ title: 'INTERVIEW SCORE SHEET', ref: 'ISS/1A2B3C4D' });
 *   doc.details([['Candidate', 'Ada Obi'], ['Position', 'M&E Officer']]);
 *   doc.heading('Ratings');
 *   doc.table(['Category', 'Rating'], [['Teamwork', '4']]);
 *   doc.save('score-sheet.pdf');
 */
import jsPDF from 'jspdf';
import autoTable, { type CellDef, type RowInput } from 'jspdf-autotable';
import { format } from 'date-fns';
import { AHNI_LOGO_BASE64 } from '@/features/hr/utils/ahniLogoBase64';
import { downloadPDF } from '@/utils/pdfDownloader';

const ORG = 'ACHIEVING HEALTH NIGERIA INITIATIVE';
const MARGIN = 12;
const LABEL_FILL: [number, number, number] = [219, 234, 254]; // tailwind blue-100
const HEAD_FILL: [number, number, number] = [239, 246, 255]; // blue-50
const BLACK: [number, number, number] = [0, 0, 0];

let logoCache: { data: string; w: number; h: number } | null = null;

async function loadLogo() {
  if (logoCache) return logoCache;
  try {
    const blob = await (await fetch('/imgs/logo.png')).blob();
    const data = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
    logoCache = { data, w: 192, h: 76 };
  } catch {
    logoCache = { data: AHNI_LOGO_BASE64, w: 51, h: 51 };
  }
  return logoCache;
}

const text = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : String(v));
/** Table cell: autotable cell objects pass through, anything else is shown as text. */
const cell = (v: unknown) =>
  v !== null && typeof v === 'object' && 'content' in (v as object) ? (v as CellDef) : text(v);
const BASE_STYLES = {
  fontSize: 9,
  cellPadding: 2,
  lineColor: BLACK,
  lineWidth: 0.2,
  textColor: [31, 41, 55] as [number, number, number],
  valign: 'top' as const,
};

export interface AhniPdfOptions {
  title: string;
  ref?: string;
  date?: Date;
  orientation?: 'portrait' | 'landscape';
}

export class AhniPdf {
  readonly doc: jsPDF;
  private y = MARGIN;
  private readonly width: number;
  private readonly height: number;
  private readonly opts: AhniPdfOptions;
  private logo!: { data: string; w: number; h: number };

  private constructor(opts: AhniPdfOptions) {
    this.opts = opts;
    this.doc = new jsPDF({ orientation: opts.orientation ?? 'portrait', unit: 'mm', format: 'a4', compress: true });
    this.width = this.doc.internal.pageSize.getWidth();
    this.height = this.doc.internal.pageSize.getHeight();
  }

  static async create(opts: AhniPdfOptions) {
    const pdf = new AhniPdf(opts);
    pdf.logo = await loadLogo();
    pdf.header();
    return pdf;
  }

  private get contentWidth() {
    return this.width - MARGIN * 2;
  }

  /** Bordered header box: logo | org name + title | ref + date. */
  private header() {
    const d = this.doc;
    const boxH = 24;
    d.setDrawColor(...BLACK);
    d.setLineWidth(0.5);
    d.rect(MARGIN, MARGIN, this.contentWidth, boxH);

    const logoH = 14;
    const logoW = (this.logo.w / this.logo.h) * logoH;
    try {
      d.addImage(this.logo.data, 'PNG', MARGIN + 3, MARGIN + (boxH - logoH) / 2, logoW, logoH);
    } catch {
      /* logo is decoration; keep going */
    }

    const cx = this.width / 2;
    d.setTextColor(31, 41, 55);
    d.setFont('helvetica', 'bold');
    d.setFontSize(12);
    d.text(ORG, cx, MARGIN + 10, { align: 'center' });
    d.setFontSize(11);
    d.text(this.opts.title.toUpperCase(), cx, MARGIN + 17, { align: 'center' });

    const rx = this.width - MARGIN - 3;
    d.setFontSize(8);
    if (this.opts.ref) d.text(`Ref: ${this.opts.ref}`, rx, MARGIN + 10, { align: 'right' });
    d.setFont('helvetica', 'normal');
    d.text(format(this.opts.date ?? new Date(), 'dd/MM/yyyy'), rx, MARGIN + 15, { align: 'right' });

    this.y = MARGIN + boxH + 6;
  }

  private ensureSpace(h: number) {
    if (this.y + h > this.height - 16) {
      this.doc.addPage();
      this.y = MARGIN;
    }
  }

  /** Section heading. */
  heading(title: string) {
    this.ensureSpace(14);
    const d = this.doc;
    d.setFont('helvetica', 'bold');
    d.setFontSize(10);
    d.setTextColor(31, 41, 55);
    d.text(title.toUpperCase(), MARGIN, this.y + 4);
    this.y += 7;
    return this;
  }

  /** Label / value grid with blue label cells, `cols` pairs per row (default 2). */
  details(pairs: [string, unknown][], cols = 2) {
    const body: RowInput[] = [];
    for (let i = 0; i < pairs.length; i += cols) {
      const row: RowInput = [];
      for (let c = 0; c < cols; c++) {
        const p = pairs[i + c];
        row.push(
          { content: p ? `${p[0]}:` : '', styles: { fillColor: p ? LABEL_FILL : [255, 255, 255], fontStyle: 'bold' } },
          { content: p ? text(p[1]) : '' }
        );
      }
      body.push(row);
    }
    const labelW = cols === 1 ? 50 : 32;
    const valueW = (this.contentWidth - labelW * cols) / cols;
    const columnStyles: Record<number, { cellWidth: number }> = {};
    for (let c = 0; c < cols; c++) {
      columnStyles[c * 2] = { cellWidth: labelW };
      columnStyles[c * 2 + 1] = { cellWidth: valueW };
    }
    this.autoTable({ body, columnStyles });
    return this;
  }

  /**
   * Bordered table with a header row. A cell may be a plain value or an
   * autotable cell object (`{ content, colSpan, styles }`) for spans / emphasis.
   * `fontSize` shrinks the text for wide tables (default 9).
   */
  table(
    head: string[],
    rows: unknown[][],
    columnStyles: Record<number, Record<string, unknown>> = {},
    fontSize?: number
  ) {
    this.autoTable({
      head: [head],
      body: rows.map(r => r.map(cell)),
      headStyles: { fillColor: HEAD_FILL, textColor: [31, 41, 55], fontStyle: 'bold', lineColor: BLACK, lineWidth: 0.2 },
      columnStyles,
      ...(fontSize ? { styles: { ...BASE_STYLES, fontSize } } : {}),
    });
    return this;
  }

  /** Plain text block (wraps to the page width). */
  paragraph(
    value: string,
    opts: { bold?: boolean; italic?: boolean; size?: number; align?: 'left' | 'center'; indent?: number } = {}
  ) {
    const d = this.doc;
    const size = opts.size ?? 9;
    const style = opts.bold && opts.italic ? 'bolditalic' : opts.bold ? 'bold' : opts.italic ? 'italic' : 'normal';
    d.setFont('helvetica', style);
    d.setFontSize(size);
    d.setTextColor(31, 41, 55);
    const indent = opts.indent ?? 0;
    const lines: string[] = d.splitTextToSize(value, this.contentWidth - indent);
    const lineH = size * 0.45;
    lines.forEach(line => {
      this.ensureSpace(lineH + 1);
      d.setFont('helvetica', style); // a page break may have reset the font
      d.setFontSize(size);
      d.setTextColor(31, 41, 55);
      const x = opts.align === 'center' ? this.width / 2 : MARGIN + indent;
      d.text(line, x, this.y + lineH, { align: opts.align ?? 'left' });
      this.y += lineH;
    });
    this.y += 3;
    return this;
  }

  /** A row of boxed figures: blue label cells above bold values. */
  stats(pairs: [string, unknown][]) {
    if (!pairs.length) return this;
    this.autoTable({
      body: [
        pairs.map(([label]) => ({ content: label, styles: { fillColor: LABEL_FILL, fontStyle: 'bold', halign: 'center' } })),
        pairs.map(([, value]) => ({ content: text(value), styles: { fontStyle: 'bold', fontSize: 11, halign: 'center' } })),
      ] as RowInput[],
    });
    return this;
  }

  /** Free text inside a bordered box (comments, notes). */
  note(label: string, value: unknown) {
    this.autoTable({
      body: [
        [{ content: label, styles: { fillColor: LABEL_FILL, fontStyle: 'bold' } }],
        [{ content: text(value), styles: { minCellHeight: 14 } }],
      ],
    });
    return this;
  }

  /** Signature lines, e.g. ['Interviewer', 'HR']. */
  signatures(roles: string[]) {
    this.ensureSpace(26);
    const d = this.doc;
    const w = this.contentWidth / roles.length;
    d.setFont('helvetica', 'normal');
    d.setFontSize(9);
    d.setTextColor(31, 41, 55);
    roles.forEach((role, i) => {
      const x = MARGIN + i * w;
      d.line(x + 2, this.y + 14, x + w - 8, this.y + 14);
      d.text(`${role} — signature & date`, x + 2, this.y + 19);
    });
    this.y += 24;
    return this;
  }

  /** Start the next block on a fresh page (with the header again). */
  newPage() {
    this.doc.addPage();
    this.header();
    return this;
  }

  space(mm = 4) {
    this.y += mm;
    return this;
  }

  private autoTable(opts: Parameters<typeof autoTable>[1]) {
    autoTable(this.doc, {
      startY: this.y,
      margin: { left: MARGIN, right: MARGIN, bottom: 16 },
      theme: 'grid',
      styles: BASE_STYLES,
      ...opts,
    });
    this.y = ((this.doc as any).lastAutoTable?.finalY ?? this.y) + 5;
  }

  private footer() {
    const d = this.doc;
    const pages = d.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      d.setPage(p);
      d.setFont('helvetica', 'normal');
      d.setFontSize(7.5);
      d.setTextColor(107, 114, 128);
      d.text(`${ORG} · ${this.opts.title}`, MARGIN, this.height - 8);
      d.text(`Page ${p} of ${pages}`, this.width - MARGIN, this.height - 8, { align: 'right' });
    }
  }

  save(filename: string) {
    this.footer();
    downloadPDF(this.doc, filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  }
}

/** Safe file name part. */
export const fileSafe = (s: string) => s.replace(/[^\w.-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 60);
