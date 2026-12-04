/**
 * Payroll runs saved on the server (hr/employee-benefits/payroll/).
 * The server calculates each month from employees' active compensation spreads.
 */
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AxiosWithToken from '@/constants/api_management/MyHttpHelperWithToken';
import type { PayrollFlag, TaxBreakdown } from './PayrollPolicy';

const BASE = 'hr/employee-benefits/payroll';

export type PayrollStatus = 'draft' | 'approved' | 'paid' | 'cancelled';

export interface PayrollEmployee {
  id?: string;
  employee_id: string;
  employee_name: string;
  employee_number: string;
  position: string | null;
  basic_salary: number;
  allowances: {
    housing: number;
    transport: number;
    meal: number;
    miscellaneous: number;
    acting_allowance?: number; // from day 61 of an acting appointment (5.6.5)
    thirteenth_month?: number; // December (5.4.4)
  };
  deductions: { tax: number; pension: number; nhis: number; loan: number; nhf: number; leave_without_pay: number; withholding: number };
  /** AHNi's 10% pension contribution, paid on top of salary (5.4.2). */
  employer_pension: number;
  lwop_days: number;
  lwop_deduction: number;
  thirteenth_month: number;
  withholding_deduction: number;
  withholding_lines: { id: string; reason: string; amount: number }[];
  tax_breakdown?: TaxBreakdown;
  flags: string[];
  gross_salary: number;
  total_deductions: number;
  net_salary: number;
  project_allocations?: Record<string, number>;
  payment_status?: string;
}

export interface PayrollRun {
  id?: string;
  month: string; // YYYY-MM
  year: number;
  total_employees: number;
  total_gross_payment: number;
  total_deductions: number;
  total_net_payment: number;
  status?: PayrollStatus;
  notes?: string | null;
  created_by_name?: string;
  created_datetime?: string;
  payment_date?: string | null;
  payment_reference?: string | null;
  /** The 25th, or the last working day before it (5.3.3). */
  pay_date?: string | null;
  /** Employees with missing / unapproved timesheets or unapproved compensation changes. */
  flags?: PayrollFlag[];
  total_employer_pension: number;
  employees: PayrollEmployee[];
  warnings?: string[];
  existing_id?: string | null;
}

const unwrap = (body: any): any => {
  let d = body;
  while (d && !Array.isArray(d) && typeof d === 'object' && 'data' in d && !('id' in d) && !('month' in d)) d = d.data;
  return d;
};
const num = (v: unknown) => Number(v ?? 0) || 0;

export function payrollError(e: any, fallback = 'Something went wrong') {
  const d = e?.response?.data;
  if (d?.message && d.message !== 'Validation error') return String(d.message);
  if (d?.detail) return String(d.detail);
  if (d && typeof d === 'object') {
    const first = Object.values(d.errors || d)[0];
    if (Array.isArray(first) && typeof first[0] === 'string') return first[0];
  }
  return e?.message || fallback;
}

function toEmployee(r: any): PayrollEmployee {
  const a = r.allowances || {};
  const d = r.deductions || {};
  return {
    id: r.id,
    employee_id: String(r.employee_id ?? r.employee),
    employee_name: r.employee_name,
    employee_number: r.employee_number,
    position: r.position ?? null,
    basic_salary: num(r.basic_salary),
    allowances: {
      housing: num(a.housing),
      transport: num(a.transport),
      meal: num(a.meal),
      miscellaneous: num(a.miscellaneous),
      acting_allowance: num(a.acting_allowance),
      thirteenth_month: num(a.thirteenth_month),
    },
    deductions: {
      tax: num(r.paye_tax ?? d.tax),
      pension: num(r.pension_deduction ?? d.pension),
      nhis: num(r.nhis_deduction ?? d.nhis),
      loan: num(r.loan_deduction ?? d.loan),
      nhf: num(r.nhf_deduction ?? d.nhf),
      leave_without_pay: num(r.lwop_deduction ?? d.leave_without_pay),
      withholding: num(r.withholding_deduction ?? d.withholding),
    },
    employer_pension: num(r.employer_pension),
    lwop_days: num(r.lwop_days),
    lwop_deduction: num(r.lwop_deduction),
    thirteenth_month: num(r.thirteenth_month),
    withholding_deduction: num(r.withholding_deduction),
    withholding_lines: Array.isArray(r.withholding_lines) ? r.withholding_lines : [],
    tax_breakdown: r.tax_breakdown && Object.keys(r.tax_breakdown).length ? r.tax_breakdown : undefined,
    flags: Array.isArray(r.flags) ? r.flags.map(String) : [],
    gross_salary: num(r.gross_salary),
    total_deductions: num(r.total_deductions),
    net_salary: num(r.net_salary),
    project_allocations: r.project_allocations,
    payment_status: r.payment_status,
  };
}

/** Allowances shown in the "Allowances" column (13th month is shown on its own). */
export const allowanceTotal = (e: PayrollEmployee) =>
  e.allowances.housing + e.allowances.transport + e.allowances.meal + e.allowances.miscellaneous + (e.allowances.acting_allowance || 0);

function toRun(b: any): PayrollRun {
  const employees: PayrollEmployee[] = (b.payroll_records || b.employees || []).map(toEmployee);
  return {
    ...b,
    flags: Array.isArray(b.flags) ? b.flags : [],
    total_employer_pension:
      b.total_employer_pension !== undefined ? num(b.total_employer_pension) : employees.reduce((s, e) => s + e.employer_pension, 0),
    total_employees: num(b.total_employees ?? b.records_count),
    total_gross_payment: num(b.total_gross_payment),
    total_deductions: num(b.total_deductions),
    total_net_payment: num(b.total_net_payment),
    employees,
  };
}

export const monthLabel = (month?: string) =>
  month ? new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '—';
export const naira = (v: number) => `₦${Number(v || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const STATUS_STYLE: Record<string, string> = {
  draft: 'bg-yellow-50 text-yellow-600',
  approved: 'bg-blue-50 text-blue-500',
  paid: 'bg-green-50 text-green-500',
  cancelled: 'bg-red-50 text-red-500',
};

export const useSavedPayrolls = () =>
  useQuery<PayrollRun[]>({
    queryKey: ['payroll-runs'],
    queryFn: async () => {
      const d = unwrap((await AxiosWithToken.get(`${BASE}/saved/`)).data);
      return (Array.isArray(d) ? d : d?.results || []).map(toRun);
    },
  });

export const usePayrollRun = (id?: string) =>
  useQuery<PayrollRun>({
    queryKey: ['payroll-run', id],
    enabled: !!id,
    queryFn: async () => toRun(unwrap((await AxiosWithToken.get(`${BASE}/${id}/detail/`)).data)),
  });

export const usePayrollActions = () => {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['payroll-runs'] });
    qc.invalidateQueries({ queryKey: ['payroll-run'] });
  };
  return {
    preview: useMutation({
      mutationFn: async (v: { month: string; employee_ids?: string[] }) =>
        toRun(unwrap((await AxiosWithToken.post(`${BASE}/generate/`, { ...v, dry_run: true })).data)),
    }),
    save: useMutation({
      mutationFn: async (v: { month: string; employee_ids?: string[]; notes?: string }) =>
        toRun(unwrap((await AxiosWithToken.post(`${BASE}/generate/`, { ...v, dry_run: false })).data)),
      onSuccess: refresh,
    }),
    approve: useMutation({
      mutationFn: async (id: string) => AxiosWithToken.patch(`${BASE}/${id}/approve/`),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: async (id: string) => AxiosWithToken.delete(`${BASE}/${id}/`),
      onSuccess: refresh,
    }),
  };
};
