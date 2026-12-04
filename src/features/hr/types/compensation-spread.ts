export interface CompensationSpreadItem {
  id: string;
  employee: string; // Employee UUID
  employeeNumber: string;
  surname: string;
  firstname: string;
  position: string;
  grade: string;
  level: string;
  location?: string;
  project: string | null;
  projectName?: string | null;
  hireDate?: string;
  /** Annual basic salary (payroll pays basic / 12 each month). */
  basic: string | number;
  /** Monthly allowances (naira). */
  housing: string | number;
  transport: string | number;
  meal: string | number;
  miscellaneous: string | number;
  totalAllowance: string | number;
  thirteenthMonth: string | number;
  grossTotal: string | number;
  /** Old flat rates; no longer used: PAYE (5.3.4) and pension (5.4.2) are worked out by payroll. */
  tax?: string | number;
  pension?: string | number;
  /** Monthly NHIS contribution (naira), tax-exempt. */
  nhis?: string | number;
  /** Monthly National Housing Fund contribution (naira), tax-exempt. */
  nhf?: string | number;
  totalDeductions?: string | number;
  netSalary?: string | number;
  is_active?: boolean;
  effective_date?: string | null;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}
