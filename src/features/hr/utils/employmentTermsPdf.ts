/**
 * Employment terms & conditions as an AHNI-branded PDF (same layout as the PO /
 * GRN forms): optional new-staff details, the summary of key terms, then the full
 * numbered sections (lines starting "(a)", "(b)"… indented as sub-clauses).
 */
import { format } from 'date-fns';
import { AhniPdf, fileSafe } from '@/utils/ahniPdf';
import type { TermsDoc } from '@/features/hr/components/offer/TermsDocument';

const CLAUSE = /^\(([a-z]|[ivx]+)\)\s*/i;

const lines = (text?: string) =>
  (text || '')
    .split(/\n+/)
    .map(l => l.trim())
    .filter(Boolean);

export async function downloadEmploymentTermsPdf(
  doc: TermsDoc & { id?: string },
  opts: {
    /** New staff member the copy is for (adds a details block and a signature line). */
    staff?: { name?: string; position?: string };
    /** Include the acceptance statement (default true). */
    withAcceptance?: boolean;
  } = {}
) {
  const ref = doc.id
    ? `ET/${String(doc.id).slice(0, 8).toUpperCase()}`
    : `ET/V${doc.version ?? 1}-${format(new Date(), 'yyyyMMdd')}`;
  const title = /^ahni/i.test(doc.title) ? doc.title : `AHNi ${doc.title}`;
  const pdf = await AhniPdf.create({ title: 'Employment Terms & Conditions', ref });

  if (doc.is_placeholder) {
    pdf.paragraph('Draft text – AHNi HR has not yet published the approved terms.', { italic: true, align: 'center' });
  }

  if (opts.staff) {
    pdf.details([
      ['Name', opts.staff.name],
      ['Position', opts.staff.position],
    ]);
  }

  pdf.paragraph(title.toUpperCase(), { bold: true, size: 11, align: 'center' });
  if (doc.version) pdf.paragraph(`Version ${doc.version}`, { size: 8, align: 'center' });

  if (doc.summary && doc.summary.length > 0) {
    pdf.heading('Terms & Conditions (Summary)');
    pdf.table(
      ['#', 'Key term'],
      doc.summary.map((s, i) => [`${i + 1}.`, s]),
      { 0: { cellWidth: 10, halign: 'right', fontStyle: 'bold' } }
    );
    pdf.paragraph('The above are key highlights. The full terms and conditions apply.', { italic: true, size: 8 });
  }

  if (doc.introduction) {
    pdf.space(2);
    lines(doc.introduction).forEach(l => pdf.paragraph(l, { indent: CLAUSE.test(l) ? 5 : 0 }));
  }

  const sections = doc.sections || [];
  if (sections.length > 0) {
    sections.forEach((s, i) => {
      pdf.heading(`${i + 1}. ${s.heading.toUpperCase()}:`);
      lines(s.text).forEach(l => pdf.paragraph(l, { indent: CLAUSE.test(l) ? 5 : 0 }));
    });
  } else if (doc.conditions?.length) {
    pdf.heading('Conditions');
    doc.conditions.forEach((c, i) => pdf.paragraph(`${i + 1}. ${c}`));
  }

  if (opts.withAcceptance !== false && doc.acceptance_statement) {
    pdf.note('Acceptance', doc.acceptance_statement);
  }
  if (opts.staff) pdf.signatures(['New staff member']);

  const who = opts.staff?.name ? `_${fileSafe(opts.staff.name)}` : '';
  pdf.save(`Employment_Terms_v${doc.version ?? 1}${who}.pdf`);
}
