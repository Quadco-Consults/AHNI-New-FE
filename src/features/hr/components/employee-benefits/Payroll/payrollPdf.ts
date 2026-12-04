/** AHNI-branded payroll report (summary + every employee's figures). */
import { AhniPdf, fileSafe } from '@/utils/ahniPdf';
import { allowanceTotal, monthLabel, type PayrollRun } from './payrollApi';

// The PDF font has no naira sign
const ngn = (v: number) => Number(v || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export async function downloadPayrollReport(run: PayrollRun) {
  const pdf = await AhniPdf.create({
    title: 'Payroll Report',
    ref: `PR/${run.month.replace('-', '')}`,
    orientation: 'landscape',
  });
  const sum = (f: (e: PayrollRun['employees'][number]) => number) => run.employees.reduce((s, e) => s + f(e), 0);

  pdf.heading('Payroll');
  pdf.details(
    [
      ['Period', monthLabel(run.month)],
      ['Pay date (Manual 5.3.3)', run.pay_date || '—'],
      ['Status', (run.status || 'draft').toUpperCase()],
      ['Employees', run.total_employees],
      ['Prepared by', run.created_by_name],
      ['Total gross (NGN)', ngn(run.total_gross_payment)],
      ['Total deductions (NGN)', ngn(run.total_deductions)],
      ['Total net pay (NGN)', ngn(run.total_net_payment)],
      ['Employer pension 10% (NGN)', ngn(run.total_employer_pension)],
      ['Employees with issues', run.flags?.length ? String(run.flags.length) : 'None'],
      ['Notes', run.notes],
    ],
    2
  );

  pdf.heading('Summary (NGN)');
  pdf.table(
    ['Basic', 'Housing', 'Transport', 'Meal', 'Misc.', 'Gross', 'PAYE', 'Pension', 'NHIS', 'NHF', 'LWOP', 'Withheld', 'Net'],
    [[
      ngn(sum(e => e.basic_salary)), ngn(sum(e => e.allowances.housing)), ngn(sum(e => e.allowances.transport)),
      ngn(sum(e => e.allowances.meal)), ngn(sum(e => e.allowances.miscellaneous)), ngn(run.total_gross_payment),
      ngn(sum(e => e.deductions.tax)), ngn(sum(e => e.deductions.pension)), ngn(sum(e => e.deductions.nhis)),
      ngn(sum(e => e.deductions.nhf)), ngn(sum(e => e.lwop_deduction)), ngn(sum(e => e.withholding_deduction)),
      ngn(run.total_net_payment),
    ]],
    {},
    8
  );

  pdf.heading('Employees (NGN)');
  const right = { halign: 'right' };
  pdf.table(
    ['#', 'Staff ID', 'Name', 'Position', 'Basic', 'Allowances', 'Gross', 'PAYE', 'Pension', 'NHIS', 'Net pay', 'Other ded.'],
    run.employees.map((e, i) => [
      i + 1,
      e.employee_number,
      e.employee_name,
      e.position || '—',
      ngn(e.basic_salary),
      ngn(allowanceTotal(e)),
      ngn(e.gross_salary),
      ngn(e.deductions.tax),
      ngn(e.deductions.pension),
      ngn(e.deductions.nhis),
      ngn(e.net_salary),
      ngn(e.deductions.nhf + e.lwop_deduction + e.withholding_deduction),
    ]),
    { 0: { cellWidth: 8 }, 4: right, 5: right, 6: right, 7: right, 8: right, 9: right, 10: { ...right, fontStyle: 'bold' }, 11: right },
    7.5
  );
  pdf.signatures(['Prepared by (HR)', 'Reviewed by (Finance)', 'Approved by']);
  pdf.save(`Payroll_${fileSafe(monthLabel(run.month))}.pdf`);
}
