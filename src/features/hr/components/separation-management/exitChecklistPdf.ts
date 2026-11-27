/** AHNi Employee Exit Clearance Checklist (V2.0 layout), AHNI-branded PDF. */
import { AhniPdf, fileSafe } from '@/utils/ahniPdf';
import { fmt, type ChecklistItem, type ExitChecklistData, type Stage } from './exitApi';

const yn = (v: string) => (v === 'yes' ? 'Yes' : v === 'no' ? 'No' : '');
const signed = (s: Stage) => (s.done ? `${s.by?.name ?? ''} — ${fmt(s.date)}` : 'Not signed');

export async function downloadExitChecklistPdf(d: ExitChecklistData) {
  const pdf = await AhniPdf.create({ title: 'Employee Exit Clearance Checklist', ref: `EX/${d.id.slice(0, 8).toUpperCase()}` });
  pdf.paragraph('Human Resource Department', { bold: true, size: 10, align: 'center' });
  const by = (c: string) => d.items.filter(i => i.category === c);
  const tasks = (items: ChecklistItem[], poc: string) =>
    pdf.table(
      ['Task', 'Date Completed', poc],
      items.map(i => [i.title, i.is_completed ? fmt(i.completed_at) : '', i.is_completed ? i.completed_by?.name ?? '' : '']),
      { 0: { cellWidth: 100 }, 1: { cellWidth: 28 } },
      8.5
    );

  pdf.heading('Employee Details');
  pdf.details([
    ['Full Name', d.staff_name],
    ['Employee ID', d.staff_id],
    ['Job Title', d.position],
    ['Department', d.department],
    ["Supervisor's Name", d.supervisor?.name],
    ['Location', d.location],
    ['Date of Separation', fmt(d.exit_date)],
    ['Project', d.project],
    ['Checklist Received', d.stages.checklist_received.done ? fmt(d.stages.checklist_received.date) : 'Not received'],
    ['Timesheet Status', d.timesheet_status.label],
  ]);

  pdf.heading('Departmental Clearance');
  tasks(by('DEPARTMENTAL'), 'Point of Contact (POC)');
  pdf.details([['Supervisor Final Certification', `All departmental deliverables and handovers completed satisfactorily. ${signed(d.stages.dept)}`]], 1);

  pdf.heading('IT Clearance');
  tasks(by('IT'), 'POC (Admin/IT Rep)');
  pdf.details([['IT Rep Signature', signed(d.stages.it)]], 1);

  pdf.heading('Finance Clearance');
  tasks(by('FINANCE'), 'POC (Finance Rep)');
  pdf.details([['Finance Rep Signature', signed(d.stages.finance)], ['Director of Finance', signed(d.stages.df)]], 1);

  pdf.heading('Human Resources Clearance');
  tasks(by('HR'), 'POC (HR Rep)');
  pdf.paragraph('Final Pay Entitlements', { bold: true, size: 9 });
  pdf.table(['Benefit', 'Yes', 'No'], by('ENTITLEMENTS').map(i => [i.title, i.response === 'yes' ? 'X' : '', i.response === 'no' ? 'X' : '']),
    { 0: { cellWidth: 120 } }, 8.5);
  pdf.details([['HR Rep Signature', signed(d.stages.hr)]], 1);

  pdf.heading('Property and Asset Return');
  pdf.table(['Item', 'Returned? (Yes/No)', 'Date Returned', 'POC'],
    by('ASSETS').map(i => [i.title, yn(i.response), i.response === 'yes' ? fmt(i.completed_at) : '', i.response ? i.completed_by?.name ?? '' : '']),
    { 0: { cellWidth: 70 } }, 8.5);

  pdf.heading('Final Clearance Certification');
  pdf.table(['Item', 'Completed? (Yes/No)', 'Comments'], by('FINAL').map(i => [i.title, yn(i.response), i.notes]),
    { 0: { cellWidth: 75 }, 1: { cellWidth: 35 } }, 8.5);

  pdf.note('Remarks/Comments/Details', d.remarks || '');

  pdf.heading('Terminal Benefit and Approvals');
  pdf.details([
    ['TB Draft (HR)', signed(d.stages.tb_draft)],
    ['TB Finance Approval', signed(d.stages.tb_finance)],
    ['HR Manager / MD-CEO', signed(d.stages.md)],
    ['Payment Status', `${d.payment_status_label}${d.payment_date ? ` — ${fmt(d.payment_date)}` : ''}${d.payment_reference ? ` (${d.payment_reference})` : ''}`],
  ], 1);
  pdf.signatures(['HR Manager', 'MD/CEO']);
  pdf.save(`Exit_Clearance_Checklist_${fileSafe(d.staff_name)}.pdf`);
}
