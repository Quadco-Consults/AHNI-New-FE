/**
 * Payroll pieces from the AHNi Shared Services Manual v1.8, sections 5.3-5.5:
 * pay date (5.3.3), issues to clear before payroll (5.3.3, 5.3.2), and how PAYE was
 * worked out (5.3.4). Used by the payroll preview, the saved payroll and the payslips.
 */
'use client';

import React from 'react';
import { AlertTriangle, CalendarDays } from 'lucide-react';

export interface TaxBreakdown {
  annual_gross?: number;
  consolidated_relief?: number;
  tax_exempt_contributions?: number;
  taxable_income?: number;
  annual_tax?: number;
  minimum_tax_applied?: boolean;
  thirteenth_month_note?: string;
  benefits_eligible?: boolean;
}

export interface PayrollFlag {
  employee_id: string;
  employee_name: string;
  issues: string[];
}

const ngn = (v: number) => `₦${Number(v || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const fmtPayDate = (d?: string | null) =>
  d ? new Date(`${d.slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : '';

/** Nigeria PAYE bands (annual naira width, rate %); the last band is open. Same as modules/hr/policy.py. */
export const PAYE_BANDS: [number | null, number][] = [
  [300000, 7],
  [300000, 11],
  [500000, 15],
  [500000, 19],
  [1600000, 21],
  [null, 24],
];

export function payeBands(taxable: number) {
  let remaining = Math.max(Number(taxable) || 0, 0);
  let from = 0;
  const rows: { label: string; rate: number; portion: number; tax: number }[] = [];
  for (const [width, rate] of PAYE_BANDS) {
    if (remaining <= 0) break;
    const portion = width === null ? remaining : Math.min(remaining, width);
    const label = width === null ? `Above ${ngn(from).replace('.00', '')}` : `${ngn(from).replace('.00', '')} - ${ngn(from + width).replace('.00', '')}`;
    rows.push({ label, rate, portion, tax: (portion * rate) / 100 });
    remaining -= portion;
    from += width ?? 0;
  }
  return rows;
}

export function PayDateNote({ payDate, className = '' }: { payDate?: string | null; className?: string }) {
  if (!payDate) return null;
  return (
    <div className={`flex items-start gap-2 text-sm text-gray-700 ${className}`}>
      <CalendarDays className="h-4 w-4 mt-0.5 text-blue-600 shrink-0" />
      <div>
        <span className="font-medium">Pay date: {fmtPayDate(payDate)}</span>
        <span className="block text-xs text-gray-500">
          Salaries are paid on the 25th, or the last working day before it when the 25th is a weekend or public holiday (Manual 5.3.3).
        </span>
      </div>
    </div>
  );
}

/** Issues the payroll found: missing / unapproved timesheets and compensation changes not yet approved. */
export function PayrollFlags({ flags }: { flags?: PayrollFlag[] }) {
  if (!flags?.length) return null;
  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-2">
      <p className="flex items-center gap-2 font-medium text-amber-900">
        <AlertTriangle className="h-4 w-4" />
        {flags.length} employee{flags.length === 1 ? '' : 's'} with issues to clear before payment
      </p>
      <p className="text-xs text-amber-800">
        Pay is based on approved timesheets (Manual 5.3.3), and every compensation change needs an approved Personnel
        Action Report (5.3.2). Resolve these, then recalculate.
      </p>
      <ul className="space-y-1.5 text-sm text-amber-900">
        {flags.map(f => (
          <li key={f.employee_id}>
            <span className="font-medium">{f.employee_name}</span>
            <ul className="list-disc pl-6">
              {f.issues.map(i => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** How the month's PAYE was worked out (5.3.4). Bands are worked out here from the taxable income. */
export function TaxBreakdownPanel({ breakdown, monthlyTax }: { breakdown?: TaxBreakdown | null; monthlyTax?: number }) {
  if (!breakdown || breakdown.annual_gross === undefined) return null;
  const bands = payeBands(Number(breakdown.taxable_income || 0));
  const row = (label: string, value: React.ReactNode, strong = false) => (
    <div className="flex justify-between gap-4 py-1 border-b border-gray-100 last:border-0">
      <span className={strong ? 'font-semibold text-gray-900' : 'text-gray-700'}>{label}</span>
      <span className={`tabular-nums ${strong ? 'font-semibold text-gray-900' : 'text-gray-900'}`}>{value}</span>
    </div>
  );
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="bg-gray-100 px-4 py-2">
        <h3 className="font-bold text-sm text-gray-900">How PAYE was worked out (annual figures)</h3>
        <p className="text-xs text-gray-600">
          Nigeria PAYE (Manual 5.3.4): relief is the higher of ₦200,000 or 1% of gross, plus 20% of gross. Pension, NHF and
          NHIS are tax-exempt. Tax is never less than 1% of gross.
        </p>
      </div>
      <div className="p-4 text-sm">
        {row('Annual gross income', ngn(breakdown.annual_gross || 0))}
        {row('Consolidated relief', `- ${ngn(breakdown.consolidated_relief || 0)}`)}
        {row('Tax-exempt contributions (pension, NHF, NHIS)', `- ${ngn(breakdown.tax_exempt_contributions || 0)}`)}
        {row('Taxable income', ngn(breakdown.taxable_income || 0), true)}
        {bands.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-medium text-gray-600 mb-1">Tax by band (worked out from the PAYE bands)</p>
            <table className="w-full text-xs">
              <thead className="text-gray-500">
                <tr>
                  <th className="text-left font-medium py-1">Band</th>
                  <th className="text-right font-medium py-1">Rate</th>
                  <th className="text-right font-medium py-1">Income in band</th>
                  <th className="text-right font-medium py-1">Tax</th>
                </tr>
              </thead>
              <tbody>
                {bands.map(b => (
                  <tr key={b.label} className="border-t border-gray-100">
                    <td className="py-1">{b.label}</td>
                    <td className="py-1 text-right tabular-nums">{b.rate}%</td>
                    <td className="py-1 text-right tabular-nums">{ngn(b.portion)}</td>
                    <td className="py-1 text-right tabular-nums">{ngn(b.tax)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-3">
          {row('Annual tax', ngn(breakdown.annual_tax || 0), true)}
          {monthlyTax !== undefined && row('PAYE this month', ngn(monthlyTax), true)}
        </div>
        {breakdown.minimum_tax_applied && (
          <p className="mt-2 text-xs text-amber-700">
            The banded tax was below the minimum, so the minimum tax of 1% of gross income applies.
          </p>
        )}
        {breakdown.thirteenth_month_note && (
          <p className="mt-2 text-xs text-gray-600">13th month (Manual 5.4.4): {breakdown.thirteenth_month_note}</p>
        )}
        {breakdown.benefits_eligible === false && (
          <p className="mt-2 text-xs text-gray-600">
            Not eligible for pension or other benefits (temporary, ad hoc, intern, volunteer or consultant; Manual 5.1.1, 5.4.2).
          </p>
        )}
      </div>
    </div>
  );
}
