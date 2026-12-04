/**
 * Performance Evaluation PDF in AHNi's OrangeHRM layout: Appraisal Information, Reviewed
 * Employee Information, Summary of evaluators, the Reviews matrix (rated sections, each item
 * against each evaluator, Overall Rating), then one page per evaluator with every section
 * (Group / Competencies / Weight / Rating / Comment, Goals, Questions, Potential Assessment).
 */
import { format } from 'date-fns';
import { AhniPdf, fileSafe } from '@/utils/ahniPdf';
import { answers, fmtDate, type Appraisal, type Evaluator, type Section } from './api';

const GROUP_FILL: [number, number, number] = [242, 242, 242]; // a faint grey for group rows only
const LABEL_FILL: [number, number, number] = [255, 255, 255]; // plain, as on the AHNi forms
const r1 = (v: number | null | undefined) => (v == null ? '' : String(Number(v)));
const r2 = (v: number | null | undefined) => (v == null ? '—' : Number(v).toFixed(2));
const w1 = (v: number) => Number(v || 0).toFixed(1);

export async function downloadReviewPdf(a: Appraisal) {
  const pdf = await AhniPdf.create({ title: 'Performance Evaluation', ref: `PA/${a.id.slice(0, 8).toUpperCase()}` });
  if (a.template.heading) pdf.paragraph(a.template.heading, { bold: true, size: 11, align: 'center' });
  if (a.template.subtitle) pdf.paragraph(a.template.subtitle, { italic: true, size: 9, align: 'center' });

  const evs = a.evaluators.filter(e => e.visible);
  const sections = a.sections ?? [];
  const rated = sections.filter(s => s.kind === 'competencies' || s.kind === 'goals');

  pdf.heading('Appraisal Information');
  pdf.details([
    ['Description', a.description],
    ['Cycle Name', a.cycle_name],
    ['Start Date', a.period_start],
    ['End Date', a.period_end],
    ['Final Rating', a.final_rating != null ? r2(a.final_rating) : 'Pending'],
    ['Time Stamp', format(new Date(), 'yyyy-MM-dd HH:mm:ss')],
    ['Appraisal Status', a.status_label.toUpperCase()],
    ['Appraisal Type', a.appraisal_type_label],
  ]);

  pdf.heading('Reviewed Employee Information');
  pdf.details([
    ['Reviewed Employee', a.employee.name],
    ['Job Title', a.job_title],
    ['Sub Unit', a.department],
    ['Location', a.location],
    ['Staff ID', a.employee.staff_id],
    ['Country', 'NIGERIA'],
  ]);

  pdf.heading('Summary — Evaluators');
  pdf.table(
    ['Code', 'Evaluator Type', 'Evaluator Name', 'Status'],
    a.evaluators.map(e => [e.code, e.type_label, e.person.name, e.status_label])
  );

  // Reviews matrix
  if (evs.length) {
    const span = 2 + evs.length;
    const rows: unknown[][] = [];
    rated.forEach(s => {
      rows.push([{ content: `${s.title.toUpperCase()} (Weight: ${w1(s.weight)})`, colSpan: span, styles: { fontStyle: 'bold', fillColor: GROUP_FILL } }]);
      s.lines.forEach(l =>
        rows.push([l.title, w1(l.weight), ...evs.map(e => (answers(s.answered_by, e.type) ? r1(l.responses[e.id]?.rating) : 'n/a'))])
      );
    });
    rows.push([
      { content: 'Overall Rating', styles: { fontStyle: 'bold', fillColor: LABEL_FILL } },
      { content: '', styles: { fillColor: LABEL_FILL } },
      ...evs.map(e => ({ content: r2(e.overall_rating), styles: { fontStyle: 'bold', fillColor: LABEL_FILL } })),
    ]);
    pdf.heading('Reviews');
    pdf.table(['', 'Weight', ...evs.map(e => e.code)], rows, { 0: { cellWidth: 80 }, 1: { cellWidth: 18, halign: 'right' } }, 8);
  }

  // One page per evaluator
  evs.forEach(e => evaluatorPage(pdf, a, e, sections));

  if (a.status === 'completed') {
    pdf.heading('Final Evaluation');
    pdf.details([
      ['Final Rating', r2(a.final_rating)],
      ['Completed On', fmtDate(a.completed_at)],
    ]);
    pdf.note('Final Comments', a.final_comment || '—');
    pdf.signatures(['Employee', 'Supervisor', 'HR']);
  }

  pdf.save(`${fileSafe(a.employee.name)}_${fileSafe(a.cycle_name)}_${a.period_end}.pdf`);
}

function evaluatorPage(pdf: AhniPdf, a: Appraisal, e: Evaluator, sections: Section[]) {
  const mine = sections.filter(s => answers(s.answered_by, e.type));
  if (!mine.some(s => s.lines.some(l => l.responses[e.id]))) return;
  pdf.newPage();
  pdf.details([
    ['Evaluator Name', e.person.name],
    ['Evaluator Type', e.type_label],
    ['Job Title', e.person.position],
    ['Sub Unit', e.person.department],
    ['Overall Rating', r2(e.overall_rating)],
    ['Location', e.person.location],
    ['Code', e.code],
    ['Country', 'Nigeria'],
    ...(e.entered_by ? ([['Entered By (HR)', e.entered_by]] as [string, unknown][]) : []),
  ]);

  mine.forEach(s => {
    const score = s.scores[e.id];
    if (s.kind === 'competencies') {
      pdf.paragraph(`${s.title.toUpperCase()}: ${r2(score)} (Weight: ${w1(s.weight)})`, { bold: true, size: 9, align: 'center' });
      pdf.table(
        ['Group', 'Competencies', 'Weight', 'Rating', 'Comment'],
        s.lines.map(l => [l.group || s.title, l.title, w1(l.weight), r1(l.responses[e.id]?.rating), l.responses[e.id]?.comment || '']),
        { 0: { cellWidth: 40 }, 1: { cellWidth: 42 }, 2: { cellWidth: 16, halign: 'right' }, 3: { cellWidth: 14 } },
        8
      );
    } else if (s.kind === 'goals') {
      pdf.paragraph(`${s.title.toUpperCase()}: ${r2(score)} (Weight: ${w1(s.weight)})`, { bold: true, size: 9, align: 'center' });
      pdf.table(
        ['Goals', 'Weight', 'Rating', 'Comment'],
        s.lines.map(l => [l.title, w1(l.weight), r1(l.responses[e.id]?.rating), l.responses[e.id]?.comment || '']),
        { 0: { cellWidth: 60 }, 1: { cellWidth: 16, halign: 'right' }, 2: { cellWidth: 14 } },
        8
      );
    } else if (s.kind === 'questions') {
      pdf.paragraph(`${s.title} (Weight: 0.0)`, { bold: true, size: 9, align: 'center' });
      pdf.table(
        ['Questions', 'Comment'],
        s.lines.map(l => [l.title, l.responses[e.id]?.comment || '']),
        { 0: { cellWidth: 55 } },
        8
      );
    } else {
      pdf.paragraph(`${s.title}: ${r2(score)}`, { bold: true, size: 9, align: 'center' });
      pdf.table(
        [s.title, 'Rating'],
        s.lines.map(l => {
          const v = l.responses[e.id]?.rating;
          return [l.title, l.options.find(o => o.value === v)?.label ?? r1(v)];
        }),
        { 0: { cellWidth: 95 } },
        8
      );
    }
  });
}
