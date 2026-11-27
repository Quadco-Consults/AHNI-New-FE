/**
 * Payroll runs saved on the server (hr/employee-benefits/payroll/).
 * The server calculates each month from employees' active compensation spreads.
 */
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AxiosWithToken from '@/constants/api_management/MyHttpHelperWithToken';

const BASE = 'hr/employee-benefits/payroll';

export type PayrollStatus = 'draft' | 'approved' | 'paid' | 'cancelled';

export interface PayrollEmployee {
  id?: string;
  employee_id: string;
  employee_name: string;
  employee_number: string;
  position: string | null;
  basic_salary: number;
  allowances: { housing: number; transport: number; meal: number; miscellaneous: number };
  deductions: { tax: number; pension: number; nhis: number; loan: number };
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
    allowances: { housing: num(a.housing), transport: num(a.transport), meal: num(a.meal), miscellaneous: num(a.miscellaneous) },
    deductions: {
      tax: num(r.paye_tax ?? d.tax),
      pension: num(r.pension_deduction ?? d.pension),
      nhis: num(r.nhis_deduction ?? d.nhis),
      loan: num(r.loan_deduction ?? d.loan),
    },
    gross_salary: num(r.gross_salary),
    total_deductions: num(r.total_deductions),
    net_salary: num(r.net_salary),
    project_allocations: r.project_allocations,
    payment_status: r.payment_status,
  };
}

function toRun(b: any): PayrollRun {
  return {
    ...b,
    total_employees: num(b.total_employees ?? b.records_count),
    total_gross_payment: num(b.total_gross_payment),
    total_deductions: num(b.total_deductions),
    total_net_payment: num(b.total_net_payment),
    employees: (b.payroll_records || b.employees || []).map(toEmployee),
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
