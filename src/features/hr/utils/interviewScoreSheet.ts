/**
 * Interview score sheets (AHNI-branded PDF): what each interviewer scored a
 * candidate, their comment per category and their recommendation.
 */
import { AhniPdf, fileSafe } from '@/utils/ahniPdf';
import { addRecommendationChecklist, recommendationText } from '@/utils/interviewRecommendation';
import type { SelectionDetail } from '@/features/hr/controllers/selectionController';

type Interview = NonNullable<SelectionDetail['interview']>;
type InterviewerSheet = Interview['interviewers'][number];

const fmt = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const pct = (v: number | null | undefined) => (v == null ? '—' : `${v}%`);
const ref = (c: SelectionDetail) => `ISS/${c.id.slice(0, 8).toUpperCase()}`;

function addSheet(pdf: AhniPdf, c: SelectionDetail, iv: Interview, i: InterviewerSheet) {
  pdf.heading('Candidate & interview');
  pdf.details([
    ['Candidate', c.name],
    ['Email', c.email],
    ['Position', c.position_applied || c.advertisement_title],
    ['Job advert', c.advertisement_title],
    ['Interview type', iv.type],
    ['Interview date', fmt(iv.date)],
  ]);

  pdf.heading('Interviewer');
  pdf.details([
    ['Interviewer', `${i.name || 'Interviewer'}${i.preferred ? ' (preferred)' : ''}`],
    ['Submitted', i.submitted ? fmt(i.submitted_at) || 'Yes' : 'Not submitted yet'],
    ['Score', pct(i.score)],
    ['Categories', String(i.ratings.length)],
  ]);

  pdf.heading('Ratings (1 – 5)');
  if (i.ratings.length) {
    pdf.table(
      ['Category', 'Rating', 'Comment'],
      i.ratings.map(r => [r.category, `${r.rating}/5${r.rating_label ? ` · ${r.rating_label}` : ''}`, r.comment || '—']),
      { 0: { cellWidth: 38, fontStyle: 'bold' }, 1: { cellWidth: 38 } }
    );
    const total = i.ratings.reduce((s, r) => s + (Number(r.rating) || 0), 0);
    pdf.details([['Total', `${total} / ${i.ratings.length * 5}`], ['Score', pct(i.score)]]);
  } else {
    pdf.note('Ratings', 'This interviewer has not submitted scores.');
  }

  addRecommendationChecklist(pdf, i as any);
  if (i.recommendation) pdf.note('Comments', i.recommendation);
  pdf.signatures(['Interviewer', 'HR']);
}

/** One interviewer's score sheet. */
export async function downloadInterviewerScoreSheet(c: SelectionDetail, interviewerIndex: number) {
  const iv = c.interview;
  const i = iv?.interviewers[interviewerIndex];
  if (!iv || !i) throw new Error('No interview scores for this candidate.');
  const pdf = await AhniPdf.create({ title: 'Interview Score Sheet', ref: ref(c) });
  addSheet(pdf, c, iv, i);
  pdf.save(`Interview_Score_Sheet_${fileSafe(c.name)}_${fileSafe(i.name || 'Interviewer')}.pdf`);
}

/** Every interviewer's sheet (one per page) plus a panel summary page. */
export async function downloadAllScoreSheets(c: SelectionDetail) {
  const iv = c.interview;
  if (!iv || !iv.interviewers.length) throw new Error('No interview scores for this candidate.');
  const pdf = await AhniPdf.create({ title: 'Interview Score Sheets', ref: ref(c) });

  pdf.heading('Panel summary');
  pdf.details([
    ['Candidate', c.name],
    ['Position', c.position_applied || c.advertisement_title],
    ['Interview type', iv.type],
    ['Interview date', fmt(iv.date)],
    ['Interview score', pct(iv.score)],
    ['Submitted', `${iv.submitted_count} of ${iv.interviewer_count}`],
  ]);
  pdf.table(
    ['Interviewer', 'Submitted', 'Score', 'Recommendation'],
    iv.interviewers.map(i => [
      `${i.name || 'Interviewer'}${i.preferred ? ' (preferred)' : ''}`,
      i.submitted ? fmt(i.submitted_at) || 'Yes' : 'No',
      pct(i.score),
      recommendationText(i as any) || i.recommendation || '—',
    ]),
    { 0: { cellWidth: 45 }, 1: { cellWidth: 28 }, 2: { cellWidth: 18 } }
  );
  if (iv.recommendation) pdf.note('Panel recommendation', iv.recommendation);

  iv.interviewers.forEach(i => {
    pdf.newPage();
    addSheet(pdf, c, iv, i);
  });
  pdf.save(`Interview_Score_Sheets_${fileSafe(c.name)}.pdf`);
}
