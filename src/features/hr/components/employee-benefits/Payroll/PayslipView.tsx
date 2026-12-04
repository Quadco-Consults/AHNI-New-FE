"use client";

import React from "react";
import {
  DocFields,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  docMoney,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";

interface PayslipData {
  employee_id: string;
  employee_name: string;
  employee_number: string;
  position: string;
  department?: string;
  month: string;
  year: number;
  basic_salary: number;
  allowances: {
    housing?: number;
    transport?: number;
    meal?: number;
    miscellaneous?: number;
  };
  deductions: {
    tax?: number;
    pension?: number;
    nhis?: number;
    loan?: number;
  };
  gross_salary: number;
  total_deductions: number;
  net_salary: number;
}

interface PayslipViewProps {
  payslip: PayslipData;
  onClose?: () => void;
}

const PayslipView: React.FC<PayslipViewProps> = ({ payslip, onClose }) => {
  const formatMonth = (month: string) => {
    const date = new Date(month + "-01");
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  const earnings: [string, number | undefined][] = [
    ["Basic Salary", payslip.basic_salary],
    ["Housing Allowance", payslip.allowances.housing],
    ["Transport Allowance", payslip.allowances.transport],
    ["Meal Allowance", payslip.allowances.meal],
    ["Other Allowances", payslip.allowances.miscellaneous],
  ];
  const deductions: [string, number | undefined][] = [
    ["PAYE Tax", payslip.deductions.tax],
    ["Pension (8%)", payslip.deductions.pension],
    ["NHIS", payslip.deductions.nhis],
    ["Loan Repayment", payslip.deductions.loan],
  ];
  const department =
    payslip.department && typeof payslip.department === "object"
      ? (payslip.department as any).name || "N/A"
      : payslip.department
        ? String(payslip.department)
        : "";

  return (
    <DocumentPage>
      <DocumentHeader title="Payslip" subtitle={`For the month of ${formatMonth(payslip.month)}`} reference={payslip.employee_number} referenceLabel="Employee ID" date={new Date()} dateLabel="Payment Date" />

      <DocFields
        rows={[
          ["Employee Name", String(payslip.employee_name || "N/A")],
          ["Employee ID", String(payslip.employee_number || "N/A")],
          ["Position", String(payslip.position || "N/A")],
          ...(department ? ([["Department", department]] as [string, string][]) : []),
          ["Pay Period", formatMonth(payslip.month)],
        ]}
      />

      <div className="mt-5 grid grid-cols-2 gap-4">
        <table className={docTable}>
          <thead>
            <tr><th className={docTh}>Earnings</th><th className={docThRight}>Amount (NGN)</th></tr>
          </thead>
          <tbody>
            {earnings.filter(([label, v]) => label === "Basic Salary" || Number(v) > 0).map(([label, v]) => (
              <tr key={label}><td className={docTd}>{label}</td><td className={docTdRight}>{docMoney(v)}</td></tr>
            ))}
            <tr className="font-bold"><td className={docTd}>Total Earnings (Gross)</td><td className={docTdRight}>{docMoney(payslip.gross_salary)}</td></tr>
          </tbody>
        </table>
        <table className={docTable}>
          <thead>
            <tr><th className={docTh}>Deductions</th><th className={docThRight}>Amount (NGN)</th></tr>
          </thead>
          <tbody>
            {deductions.filter(([, v]) => Number(v) > 0).map(([label, v]) => (
              <tr key={label}><td className={docTd}>{label}</td><td className={docTdRight}>{docMoney(v)}</td></tr>
            ))}
            <tr className="font-bold"><td className={docTd}>Total Deductions</td><td className={docTdRight}>{docMoney(payslip.total_deductions)}</td></tr>
          </tbody>
        </table>
      </div>

      <table className={`${docTable} mt-4`}>
        <tbody>
          <tr className="text-[15px] font-bold"><td className={docTd}>NET PAY</td><td className={`${docTdRight} w-48`}>{docMoney(payslip.net_salary, "NGN ")}</td></tr>
        </tbody>
      </table>

      <DocumentFooter note={<>This is a system-generated payslip and does not require a signature. AHNi ERP - Payroll Management.</>} />
    </DocumentPage>
  );
};

export default PayslipView;
