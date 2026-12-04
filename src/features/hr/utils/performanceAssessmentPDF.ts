/**
 * Performance assessment PDFs (AHNI-branded, same layout as the PO / GRN forms):
 * the full assessment with every evaluator, and one evaluator's sheet.
 */
import { format } from 'date-fns';
import { AhniPdf, fileSafe } from '@/utils/ahniPdf';

interface PDFData {
  assessment: any;
  evaluatorRatings?: any[];
}

const LABEL_FILL: [number, number, number] = [255, 255, 255]; // plain, as on the AHNi forms
const GROUP_FILL: [number, number, number] = [242, 242, 242]; // a faint grey for group rows only

const refFor = (assessment: any) =>
  assessment?.id ? `PA/${String(assessment.id).slice(0, 8).toUpperCase()}` : `PA/${format(new Date(), 'yyyyMMdd')}`;

const num = (v: unknown, digits: number) => parseFloat(String(v ?? '0')).toFixed(digits);

const goalWeightOf = (goal: any) => {
  const raw =
    goal.total_weight ||
    goal.narratives?.reduce((sum: number, n: any) => sum + parseFloat(n.weight?.toString() || '0'), 0) ||
    0;
  return parseFloat(raw?.toString() || '0');
};

const evaluatorCode = (ev: any, idx: number) => `${ev.evaluator_type === 'self' ? 'S' : 'M'}-EV-${idx + 1}`;

export const generatePerformanceAssessmentPDF = async (data: PDFData) => {
  try {
    const { assessment, evaluatorRatings = [] } = data;
    const goals = assessment.employee_goals || assessment.goals || [];
    const evaluators: any[] = assessment.evaluators || [];

    const pdf = await AhniPdf.create({ title: 'Performance Evaluation', ref: refFor(assessment) });
    pdf.paragraph('INTRODUCTORY PERFORMANCE ASSESSMENT', { bold: true, size: 10, align: 'center' });
    pdf.paragraph('To be completed within the first 90 days of employment', { italic: true, size: 9, align: 'center' });

    // Final rating = average of completed evaluators' final ratings
    const calculateFinalRating = () => {
      const done = evaluators.filter((ev: any) => ev.status === 'completed' && ev.final_rating);
      if (done.length > 0) {
        const total = done.reduce((sum: number, ev: any) => sum + parseFloat(ev.final_rating.toString()), 0);
        return (total / done.length).toFixed(2);
      }
      return assessment.final_rating ? num(assessment.final_rating, 2) : 'Pending';
    };

    pdf.heading('Appraisal Information');
    pdf.details([
      ['Description', assessment.description || 'N/A'],
      ['End Date', assessment.end_date || 'N/A'],
      ['Start Date', assessment.start_date || 'N/A'],
      ['Cycle Name', assessment.cycle_name || 'N/A'],
      ['Final Rating', calculateFinalRating()],
      ['Time Stamp', new Date().toISOString().slice(0, 19).replace('T', ' ')],
      ['Appraisal Status', (assessment.status || 'draft').toUpperCase()],
    ]);

    const emp = typeof assessment.employee === 'object' && assessment.employee ? assessment.employee : null;
    const employeeName =
      assessment.employee_name ||
      (emp
        ? `${emp.legal_firstname || emp.first_name || ''} ${emp.legal_lastname || emp.last_name || ''}`.trim()
        : '') ||
      'Unknown Employee';
    const jobTitle = assessment.employee_job_title || (emp ? emp.job_title || emp.job_id || '' : '') || 'N/A';
    const location = emp ? emp.location || 'N/A' : 'N/A';
    const country = emp ? emp.country || 'NIGERIA' : 'NIGERIA';

    pdf.heading('Reviewed Employee Information');
    pdf.details([
      ['Reviewed Employee', employeeName],
      ['Location', location],
      ['Job Title', jobTitle],
      ['Country', country],
    ]);

    pdf.heading('Summary — Evaluators');
    pdf.table(
      ['Code', 'Evaluator Type', 'Evaluator Name'],
      evaluators.map((ev: any, index: number) => [
        evaluatorCode(ev, index),
        ev.evaluator_type === 'self' ? 'Self' : 'Main Evaluator',
        ev.evaluator_name ||
          (typeof ev.evaluator === 'object' && ev.evaluator
            ? `${ev.evaluator.first_name} ${ev.evaluator.last_name}`
            : 'Unknown'),
      ])
    );

    // Reviews matrix: each goal / narrative against each evaluator's rating
    const headerRow = ['Goal / Narrative', 'Weight'];
    if (evaluators.length > 0) {
      evaluators.forEach((ev: any, idx: number) => {
        headerRow.push(`${ev.status === 'completed' ? '[done] ' : ''}${evaluatorCode(ev, idx)}`);
      });
    } else {
      headerRow.push('Status');
    }
    const span = headerRow.length;
    const reviewRows: unknown[][] = [];

    if (!evaluators.some((ev: any) => ev.status === 'completed')) {
      reviewRows.push([
        {
          content:
            'Note: No evaluations have been completed yet. Ratings will appear here once evaluators submit their assessments.',
          colSpan: span,
          styles: { fontStyle: 'italic' },
        },
      ]);
    }

    goals.forEach((goal: any) => {
      const goalTitle = goal.title || 'Untitled Goal';
      const goalWeight = goalWeightOf(goal);
      reviewRows.push([
        {
          content: `${goalTitle.toUpperCase()} (Weight: ${goalWeight ? goalWeight.toFixed(1) : '0'})`,
          colSpan: span,
          styles: { fontStyle: 'bold', fillColor: GROUP_FILL },
        },
      ]);

      if (goal.narratives && goal.narratives.length > 0) {
        goal.narratives.forEach((narrative: any) => {
          const w = parseFloat(narrative.weight?.toString() || '0');
          const row: unknown[] = [narrative.description || 'No description', w ? w.toFixed(1) : '0'];
          if (evaluators.length > 0) {
            evaluators.forEach((ev: any) => {
              const goalRating = ev.goal_ratings?.find((gr: any) => gr.goal_id === goal.id);
              const nr = goalRating?.narratives?.find(
                (n: any) => n.description === narrative.description || n.narrative_id === narrative.id
              );
              row.push(nr?.rating?.toString() || '-');
            });
          } else {
            row.push('Pending Evaluation');
          }
          reviewRows.push(row);
        });
      } else {
        const row: unknown[] = [goalTitle, goalWeight ? goalWeight.toFixed(1) : '0'];
        if (evaluators.length > 0) {
          evaluators.forEach((ev: any) => {
            const er = evaluatorRatings.find((r: any) => r.evaluator_id === ev.id);
            const gr = er?.goal_ratings?.find((g: any) => g.goal_id === goal.id);
            row.push(gr?.rating?.toString() || '-');
          });
        } else {
          row.push('Pending Evaluation');
        }
        reviewRows.push(row);
      }
    });

    const overall: unknown[] = [{ content: 'Overall Rating', styles: { fontStyle: 'bold', fillColor: LABEL_FILL } }, ''];
    if (evaluators.length > 0) {
      evaluators.forEach((ev: any) => overall.push(ev.final_rating ? num(ev.final_rating, 2) : '-'));
    } else {
      overall.push('Pending');
    }
    reviewRows.push(overall);

    pdf.heading('Reviews');
    pdf.table(headerRow, reviewRows, { 0: { cellWidth: 80 }, 1: { cellWidth: 18, halign: 'center' } }, 8);

    // One section per completed evaluator
    evaluators.forEach((evaluator: any) => {
      if (evaluator.status !== 'completed') return;
      const evaluatorUser = typeof evaluator.evaluator === 'object' ? evaluator.evaluator : null;

      pdf.newPage();
      pdf.heading(`Evaluator: ${evaluator.evaluator_name || 'Unknown Evaluator'}`);
      pdf.details([
        ['Evaluator Type', evaluator?.evaluator_type === 'self' ? 'Self' : 'Main Evaluator'],
        ['Job Title', evaluatorUser?.job_title || 'N/A'],
        ['Overall Rating', evaluator.final_rating ? num(evaluator.final_rating, 2) : 'N/A'],
        ['Country', evaluatorUser?.country || 'Nigeria'],
      ]);

      (evaluator.goal_ratings || []).forEach((goalRating: any) => {
        const goal = goals.find((g: any) => g.id === goalRating.goal_id);
        if (!goal) return;
        const goalWeight = goalWeightOf(goal);
        pdf.heading(
          `${goal.title?.toUpperCase() || 'UNTITLED GOAL'}: ${goalWeight ? goalWeight.toFixed(2) : '0'} (Weight: ${goalWeight ? goalWeight.toFixed(1) : '0'})`
        );
        if (goalRating.narratives && goalRating.narratives.length > 0) {
          pdf.table(
            ['Group', 'Competencies', 'Weight | Rating', 'Comment'],
            goalRating.narratives.map((n: any) => [
              goal.title || 'Untitled Goal',
              n.description || 'No description',
              n.rating?.toString() || '-',
              n.comment || '',
            ]),
            { 0: { cellWidth: 40 }, 1: { cellWidth: 60 }, 2: { cellWidth: 26, halign: 'center' } },
            8
          );
        }
        if (goalRating.manager_comment) pdf.note('Manager Comments', goalRating.manager_comment);
      });
    });

    const filename = `${assessment.id || 'performance'}_${fileSafe(employeeName)}_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
    pdf.save(filename);
    return filename;
  } catch (error) {
    console.error('PDF Generation Error:', error);
    throw new Error(`PDF Generation Failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

// Generate PDF for a single evaluator's assessment
export const generateIndividualEvaluatorPDF = async (data: { assessment: any; evaluator: any; goals: any[] }) => {
  try {
    const { assessment, evaluator, goals } = data;
    const evaluatorName = evaluator.evaluator_name || 'Unknown Evaluator';

    const pdf = await AhniPdf.create({ title: 'Individual Performance Evaluation', ref: refFor(assessment) });
    pdf.paragraph(`Evaluator: ${evaluatorName}`, { bold: true, size: 11, align: 'center' });

    pdf.heading('Assessment Information');
    pdf.details([
      ['Assessment ID', assessment.assessment_number || assessment.id],
      ['Cycle', assessment.cycle_name || 'N/A'],
      ['Employee', assessment.employee_name || 'N/A'],
      ['Status', evaluator.status?.toUpperCase() || 'PENDING'],
      ['Evaluator Type', evaluator.evaluator_type === 'self' ? 'Self Evaluation' : 'Manager Evaluation'],
      ['Final Rating', evaluator.final_rating ? `${num(evaluator.final_rating, 2)}/5` : 'N/A'],
    ]);

    if (evaluator.goal_ratings && evaluator.goal_ratings.length > 0) {
      pdf.heading('Goal Evaluations');
      evaluator.goal_ratings.forEach((goalRating: any, index: number) => {
        const goal = goals.find((g: any) => g.id === goalRating.goal_id);
        if (!goal) return;
        const goalWeight = goalWeightOf(goal);
        pdf.heading(
          `${index + 1}. ${goal.title?.toUpperCase() || 'UNTITLED GOAL'} (Weight: ${goalWeight ? goalWeight.toFixed(1) : '0'}%)`
        );
        if (goalRating.narratives && goalRating.narratives.length > 0) {
          pdf.table(
            ['Task/Narrative', 'Rating', 'Comment'],
            goalRating.narratives.map((n: any) => [
              n.description || 'No description',
              n.rating?.toString() || 'N/A',
              n.comment || 'No comment',
            ]),
            { 0: { cellWidth: 80 }, 1: { cellWidth: 22, halign: 'center' } },
            8
          );
        }
        if (goalRating.manager_comment) pdf.note('Manager Comments', goalRating.manager_comment);
      });
    }

    if (evaluator.competency_ratings && evaluator.competency_ratings.length > 0) {
      pdf.heading('Competency Evaluations');
      pdf.table(
        ['#', 'Competency', 'Rating', 'Comments'],
        evaluator.competency_ratings.map((c: any, i: number) => [
          String(i + 1),
          c.competency || 'Unknown Competency',
          c.rating?.toString() || 'N/A',
          c.comments || 'No comments',
        ]),
        { 0: { cellWidth: 12, halign: 'center' }, 1: { cellWidth: 60 }, 2: { cellWidth: 22, halign: 'center' } },
        8
      );
    }

    if (evaluator.overall_comments) pdf.note('Overall Comments', evaluator.overall_comments);

    const filename = `${assessment.id}_${fileSafe(evaluatorName)}_${fileSafe(assessment.employee_name || 'Employee')}_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
    pdf.save(filename);
    return filename;
  } catch (error) {
    console.error('Individual Evaluator PDF Generation Error:', error);
    throw new Error(`Individual PDF Generation Failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};
