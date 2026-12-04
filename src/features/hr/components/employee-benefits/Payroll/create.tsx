"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";

import Card from "@/components/Card";
import GoBack from "@/components/GoBack";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { allowanceTotal, monthLabel, naira, payrollError, usePayrollActions, type PayrollRun } from "./payrollApi";
import { PayDateNote, PayrollFlags } from "./PayrollPolicy";

const MONTHS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];

const PayrollCreate: React.FC = () => {
  const router = useRouter();
  const now = new Date();
  const [year, setYear] = useState(String(now.getFullYear()));
  const [mon, setMon] = useState(String(now.getMonth() + 1).padStart(2, "0"));
  const [notes, setNotes] = useState("");
  const [preview, setPreview] = useState<PayrollRun | null>(null);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const { preview: calc, save } = usePayrollActions();

  const month = `${year}-${mon}`;
  const years = Array.from({ length: 4 }, (_, i) => String(now.getFullYear() - 2 + i));

  const included = useMemo(() => (preview?.employees || []).filter((e) => !excluded.has(e.employee_id)), [preview, excluded]);
  const totals = useMemo(
    () => ({
      gross: included.reduce((s, e) => s + e.gross_salary, 0),
      deductions: included.reduce((s, e) => s + e.total_deductions, 0),
      net: included.reduce((s, e) => s + e.net_salary, 0),
      employerPension: included.reduce((s, e) => s + e.employer_pension, 0),
    }),
    [included]
  );

  const runPreview = async () => {
    try {
      const r = await calc.mutateAsync({ month });
      setPreview(r);
      setExcluded(new Set());
    } catch (e) {
      setPreview(null);
      toast.error(payrollError(e, "Could not calculate the payroll"));
    }
  };

  const saveDraft = async () => {
    if (!included.length) return toast.error("Select at least one employee.");
    try {
      const r = await save.mutateAsync({ month, notes, employee_ids: included.map((e) => e.employee_id) });
      toast.success(`Payroll for ${monthLabel(month)} saved as draft`);
      router.push(`/dashboard/hr/employee-benefit/pay-roll/${r.id}`);
    } catch (e) {
      toast.error(payrollError(e, "Could not save the payroll"));
    }
  };

  const toggle = (id: string) =>
    setExcluded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const allOn = preview && excluded.size === 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <GoBack />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Generate Payroll</h1>
          <p className="text-sm text-gray-600">
            Calculated from each employee&apos;s active compensation spreads: annual basic ÷ 12 plus monthly allowances.
            PAYE follows the Nigeria tax bands (Manual 5.3.4); pension is 8% from the employee and 10% from AHNi on basic +
            housing + transport (5.4.2); NHIS and NHF are monthly amounts. Leave without pay (5.5.4), acting allowances
            (5.6.5), salary withholdings (5.3.6) and, in December, the 13th month (5.4.4) are applied automatically.
          </p>
        </div>
      </div>

      <Card className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label>Month</Label>
          <Select value={mon} onValueChange={(v) => { setMon(v); setPreview(null); }}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {MONTHS.map((m) => (
                <SelectItem key={m} value={m}>
                  {new Date(`2026-${m}-01T00:00:00`).toLocaleDateString("en-GB", { month: "long" })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Year</Label>
          <Select value={year} onValueChange={(v) => { setYear(v); setPreview(null); }}>
            <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {years.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={runPreview} disabled={calc.isPending}>
          {calc.isPending ? "Calculating…" : preview ? "Recalculate" : "Calculate"}
        </Button>
      </Card>

      {preview && (
        <Card className="space-y-3">
          <PayDateNote payDate={preview.pay_date} />
          <PayrollFlags flags={preview.flags} />
        </Card>
      )}

      {preview?.existing_id && (
        <Card className="border-yellow-300 bg-yellow-50 text-sm text-yellow-800">
          A payroll for {monthLabel(preview.month)} already exists.{" "}
          <Link className="underline font-medium" href={`/dashboard/hr/employee-benefit/pay-roll/${preview.existing_id}`}>
            Open it
          </Link>{" "}
          — delete it first if you need to regenerate a draft.
        </Card>
      )}

      {!!preview?.warnings?.length && (
        <Card className="border-yellow-300 bg-yellow-50 space-y-1">
          <p className="flex items-center gap-2 font-medium text-yellow-800">
            <AlertTriangle className="h-4 w-4" /> Check these compensation spreads
          </p>
          <ul className="list-disc pl-6 text-sm text-yellow-800">
            {preview.warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        </Card>
      )}

      {preview && (
        <>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
            {[
              ["Employees", String(included.length)],
              ["Gross pay", naira(totals.gross)],
              ["Deductions", naira(totals.deductions)],
              ["Net pay", naira(totals.net)],
              ["Employer pension (10%)", naira(totals.employerPension)],
            ].map(([k, v]) => (
              <Card key={k} className="p-4">
                <p className="text-sm text-gray-600">{k}</p>
                <p className="mt-1 text-xl font-bold tabular-nums">{v}</p>
              </Card>
            ))}
          </div>

          <Card className="p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-3 w-10">
                      <Checkbox
                        checked={!!allOn}
                        onCheckedChange={() =>
                          setExcluded(allOn ? new Set(preview.employees.map((e) => e.employee_id)) : new Set())
                        }
                        aria-label="Select all"
                      />
                    </th>
                    {["Staff ID", "Name", "Position", "Basic", "Allowances", "13th month", "Gross", "PAYE", "Pension", "NHIS", "NHF", "Leave without pay", "Withholding", "Net pay", "Employer pension"].map((h) => (
                      <th key={h} className="p-3 text-left font-medium whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.employees.map((e) => {
                    return (
                      <tr key={e.employee_id} className={`border-t ${excluded.has(e.employee_id) ? "opacity-50" : ""}`}>
                        <td className="p-3">
                          <Checkbox checked={!excluded.has(e.employee_id)} onCheckedChange={() => toggle(e.employee_id)} aria-label={`Include ${e.employee_name}`} />
                        </td>
                        <td className="p-3 whitespace-nowrap">{e.employee_number}</td>
                        <td className="p-3 whitespace-nowrap font-medium">
                          {e.employee_name}
                          {e.flags.length > 0 && (
                            <span className="ml-1 inline-flex items-center text-amber-600" title={e.flags.join("\n")}>
                              <AlertTriangle className="h-3.5 w-3.5" aria-label={`${e.flags.length} issue(s)`} />
                            </span>
                          )}
                        </td>
                        <td className="p-3">{e.position || "—"}</td>
                        <td className="p-3 text-right tabular-nums">{naira(e.basic_salary)}</td>
                        <td className="p-3 text-right tabular-nums">{naira(allowanceTotal(e))}</td>
                        <td className="p-3 text-right tabular-nums">{e.thirteenth_month ? naira(e.thirteenth_month) : "—"}</td>
                        <td className="p-3 text-right tabular-nums">{naira(e.gross_salary)}</td>
                        <td className="p-3 text-right tabular-nums">{naira(e.deductions.tax)}</td>
                        <td className="p-3 text-right tabular-nums">{naira(e.deductions.pension)}</td>
                        <td className="p-3 text-right tabular-nums">{naira(e.deductions.nhis)}</td>
                        <td className="p-3 text-right tabular-nums">{naira(e.deductions.nhf)}</td>
                        <td className="p-3 text-right tabular-nums" title={e.lwop_days ? `${e.lwop_days} day(s) of leave without pay` : undefined}>
                          {e.lwop_deduction ? `${naira(e.lwop_deduction)} (${e.lwop_days} d)` : "—"}
                        </td>
                        <td className="p-3 text-right tabular-nums" title={e.withholding_lines.map((l) => `${l.reason}: ${naira(l.amount)}`).join("\n") || undefined}>
                          {e.withholding_deduction ? naira(e.withholding_deduction) : "—"}
                        </td>
                        <td className={`p-3 text-right tabular-nums font-semibold ${e.net_salary < 0 ? "text-red-600" : ""}`}>{naira(e.net_salary)}</td>
                        <td className="p-3 text-right tabular-nums text-gray-600">{naira(e.employer_pension)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="space-y-3">
            <div className="space-y-1.5">
              <Label>Notes (optional)</Label>
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Includes November arrears" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => router.push("/dashboard/hr/employee-benefit/pay-roll")}>
                Cancel
              </Button>
              <Button onClick={saveDraft} disabled={save.isPending || !!preview.existing_id || !included.length}>
                {save.isPending ? "Saving…" : `Save payroll for ${monthLabel(month)}`}
              </Button>
            </div>
          </Card>
        </>
      )}
    </div>
  );
};

export default PayrollCreate;
