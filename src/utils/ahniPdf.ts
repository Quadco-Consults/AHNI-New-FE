/**
 * AHNi PDF documents in the plain style of the AHNi Payment Request Form (see
 * src/components/documents/DocumentShell.tsx for the on-screen version): AHNi logo,
 * organisation name and address, Ref / date on the right, one centred title over a
 * thin rule, Times, thin black tables with no fills, and a footer with the page number.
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

const ORG = 'Achieving Health Nigeria Initiative (AHNi)';
const ADDRESS = 'No. 30 Anthony Enahoro Street, Utako District, Abuja, Nigeria';
const FONT = 'times';
const MARGIN = 12;
const WHITE: [number, number, number] = [255, 255, 255];
const LABEL_FILL = WHITE; // labels are bold, not shaded
const HEAD_FILL = WHITE;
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

const text = (v: unknown) => (v === null || v === undefined || v === '' ? '-' : String(v));
/** Table cell: autotable cell objects pass through, anything else is shown as text. */
const cell = (v: unknown) =>
  v !== null && typeof v === 'object' && 'content' in (v as object) ? (v as CellDef) : text(v);
const BASE_STYLES = {
  font: FONT,
  fontSize: 9.5,
  cellPadding: 1.8,
  lineColor: BLACK,
  lineWidth: 0.15,
  textColor: BLACK,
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

  /** Logo, organisation name and address | Ref + date; then the centred title over a thin rule. */
  private header() {
    const d = this.doc;
    const logoH = 13;
    const logoW = (this.logo.w / this.logo.h) * logoH;
    try {
      d.addImage(this.logo.data, 'PNG', MARGIN, MARGIN, logoW, logoH);
    } catch {
      /* logo is decoration; keep going */
    }
    d.setTextColor(...BLACK);
    d.setFont(FONT, 'bold');
    d.setFontSize(10);
    d.text(ORG, MARGIN, MARGIN + logoH + 5);
    d.setFont(FONT, 'normal');
    d.setFontSize(8.5);
    d.text(ADDRESS, MARGIN, MARGIN + logoH + 9);

    const rx = this.width - MARGIN;
    d.setFontSize(9.5);
    let ry = MARGIN + 4;
    if (this.opts.ref) {
      d.setFont(FONT, 'bold');
      d.text(`Ref: ${this.opts.ref}`, rx, ry, { align: 'right' });
      ry += 5;
    }
    d.setFont(FONT, 'normal');
    d.text(`Date: ${format(this.opts.date ?? new Date(), 'd MMMM yyyy')}`, rx, ry, { align: 'right' });

    const ty = MARGIN + logoH + 18;
    d.setFont(FONT, 'bold');
    d.setFontSize(13);
    d.text(this.opts.title.toUpperCase(), this.width / 2, ty, { align: 'center' });
    d.setDrawColor(...BLACK);
    d.setLineWidth(0.3);
    d.line(MARGIN, ty + 2.5, this.width - MARGIN, ty + 2.5);

    this.y = ty + 8;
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
    d.setFont(FONT, 'bold');
    d.setFontSize(10);
    d.setTextColor(...BLACK);
    d.text(title.toUpperCase(), MARGIN, this.y + 4);
    this.y += 7;
    return this;
  }

  /** Label / value grid with bold label cells, `cols` pairs per row (default 2). */
  details(pairs: [string, unknown][], cols = 2) {
    const body: RowInput[] = [];
    for (let i = 0; i < pairs.length; i += cols) {
      const row: RowInput = [];
      for (let c = 0; c < cols; c++) {
        const p = pairs[i + c];
        row.push(
          { content: p ? `${p[0]}:` : '', styles: { fillColor: LABEL_FILL, fontStyle: 'bold' } },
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
      headStyles: { fillColor: HEAD_FILL, textColor: BLACK, fontStyle: 'bold', lineColor: BLACK, lineWidth: 0.15 },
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
    d.setFont(FONT, style);
    d.setFontSize(size);
    d.setTextColor(...BLACK);
    const indent = opts.indent ?? 0;
    const lines: string[] = d.splitTextToSize(value, this.contentWidth - indent);
    const lineH = size * 0.45;
    lines.forEach(line => {
      this.ensureSpace(lineH + 1);
      d.setFont(FONT, style); // a page break may have reset the font
      d.setFontSize(size);
      d.setTextColor(...BLACK);
      const x = opts.align === 'center' ? this.width / 2 : MARGIN + indent;
      d.text(line, x, this.y + lineH, { align: opts.align ?? 'left' });
      this.y += lineH;
    });
    this.y += 3;
    return this;
  }

  /** A row of boxed figures: bold labels above the values. */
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

  /** Signature boxes, e.g. ['Interviewer', 'HR']: role, then Name / Signature / Date lines. */
  signatures(roles: string[]) {
    this.ensureSpace(30);
    const d = this.doc;
    const w = this.contentWidth / roles.length;
    const h = 26;
    d.setDrawColor(...BLACK);
    d.setLineWidth(0.15);
    d.setTextColor(...BLACK);
    roles.forEach((role, i) => {
      const x = MARGIN + i * w;
      d.rect(x, this.y, w, h);
      d.setFont(FONT, 'bold');
      d.setFontSize(9.5);
      d.text(`${String.fromCharCode(65 + i)}. ${role}`, x + 2, this.y + 5);
      d.setFont(FONT, 'normal');
      d.setFontSize(9);
      ['Name', 'Signature', 'Date'].forEach((l, k) => {
        const ly = this.y + 11 + k * 6;
        d.text(`${l}:`, x + 2, ly);
        d.line(x + 18, ly + 0.5, x + w - 3, ly + 0.5);
      });
    });
    this.y += h + 5;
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
      // move a row that does not fit to the next page instead of splitting it (a split note left an
      // empty box at the top of the next page)
      rowPageBreak: 'avoid',
      ...opts,
    });
    this.y = ((this.doc as any).lastAutoTable?.finalY ?? this.y) + 5;
  }

  private footer() {
    const d = this.doc;
    const pages = d.getNumberOfPages();
    const generated = `Generated from AHNi ERP on ${format(new Date(), 'd MMMM yyyy')}`;
    for (let p = 1; p <= pages; p++) {
      d.setPage(p);
      d.setDrawColor(...BLACK);
      d.setLineWidth(0.15);
      d.line(MARGIN, this.height - 11, this.width - MARGIN, this.height - 11);
      d.setFont(FONT, 'normal');
      d.setFontSize(8);
      d.setTextColor(...BLACK);
      d.text(`${this.opts.title} - ${generated}`, MARGIN, this.height - 7);
      d.text(`Page ${p} of ${pages}`, this.width - MARGIN, this.height - 7, { align: 'right' });
    }
  }

  save(filename: string) {
    this.footer();
    downloadPDF(this.doc, filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  }
}

/** Safe file name part. */
export const fileSafe = (s: string) => s.replace(/[^\w.-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 60);
