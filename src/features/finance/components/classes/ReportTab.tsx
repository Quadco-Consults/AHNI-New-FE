"use client";

/** Budget against spending by class, with totals, over-budget classes highlighted and unclassified
 *  spending shown. Exports CSV. */
import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { amount, apiMessage, componentName, unwrapAll } from "./classApi";

type Row = {
  id: string; class: string; component: string; code: string; description: string; cost_category: string | null;
  budget: string; spent: string; balance: string; used_percent: number | null; over_budget: boolean;
};
type Report = { classes: Row[]; total_budget: string; total_spent: string; unclassified_spent: string };

const csvCell = (v: any) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export default function ReportTab({ projectId, projectLabel }: { projectId: string; projectLabel: string }) {
  const [components, setComponents] = useState<string[]>([]);
  const [component, setComponent] = useState<string | null>(null);
  const [data, setData] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState("");
  const [onlySpent, setOnlySpent] = useState(false);

  useEffect(() => {
    setComponent(null);
    AxiosWithToken.get(`projects/classes/report/?project=${projectId}`)
      .then((r) => {
        const d = unwrapAll<Report>(r.data);
        setComponents(Array.from(new Set((d?.classes || []).map((c) => c.component || ""))).sort());
      })
      .catch(() => setComponents([]));
  }, [projectId]);

  useEffect(() => {
    setLoading(true);
    const q = component === null ? "" : `&component=${encodeURIComponent(component)}`;
    AxiosWithToken.get(`projects/classes/report/?project=${projectId}${q}`)
      .then((r) => { setData(unwrapAll<Report>(r.data)); setFailed(""); })
      .catch((e) => { setData(null); setFailed(apiMessage(e, "The report could not be loaded.")); })
      .finally(() => setLoading(false));
  }, [projectId, component]);

  const rows = useMemo(() => (data?.classes || []).filter((r) => !onlySpent || Number(r.spent) > 0 || Number(r.budget) > 0),
    [data, onlySpent]);
  const over = rows.filter((r) => r.over_budget).length;
  const totalBudget = Number(data?.total_budget) || 0;
  const totalSpent = Number(data?.total_spent) || 0;
  const unclassified = Number(data?.unclassified_spent) || 0;

  const exportCsv = () => {
    const head = ["Office/component", "Code", "Class", "Description", "Cost category", "Budget", "Spent", "Balance", "Used %", "Over budget"];
    const lines = [head.join(",")];
    rows.forEach((r) => lines.push([r.component, r.code, r.class, r.description, r.cost_category, r.budget, r.spent, r.balance,
      r.used_percent ?? "", r.over_budget ? "Yes" : "No"].map(csvCell).join(",")));
    lines.push(["", "", "Total", "", "", totalBudget.toFixed(2), totalSpent.toFixed(2), (totalBudget - totalSpent).toFixed(2), "", ""].map(csvCell).join(","));
    if (component === null) lines.push(["", "", "Spending without a class", "", "", "", unclassified.toFixed(2), "", "", ""].map(csvCell).join(","));
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `class-report-${projectLabel.replace(/[^\w.-]+/g, "_")}${component ? `-${component.replace(/[^\w.-]+/g, "_")}` : ""}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="font-medium">Office / component</span>
            <select className="mt-1 h-10 w-64 rounded-md border px-2 text-sm" value={component === null ? "__all" : component}
                    onChange={(e) => setComponent(e.target.value === "__all" ? null : e.target.value)}>
              <option value="__all">All offices and components</option>
              {components.map((c) => <option key={c} value={c}>{componentName(c)}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input type="checkbox" checked={onlySpent} onChange={(e) => setOnlySpent(e.target.checked)} />
            Hide classes with no budget and no spending
          </label>
        </div>
        <Button type="button" variant="outline" disabled={!data || rows.length === 0} onClick={exportCsv}
                title={!data || rows.length === 0 ? "Nothing to export." : ""}>
          <Download className="mr-1 h-4 w-4" /> Export CSV
        </Button>
      </div>

      {data && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Budget" value={amount(totalBudget)} />
          <Stat label="Spent" value={amount(totalSpent)} />
          <Stat label="Balance" value={amount(totalBudget - totalSpent)} tone={totalBudget - totalSpent < 0 ? "bad" : undefined} />
          <Stat label="Spending without a class" value={component === null ? amount(unclassified) : "All offices only"}
                tone={component === null && unclassified > 0 ? "warn" : undefined}
                hint={component === null && unclassified > 0 ? "Recorded expenditure not charged to any class. Classify the documents." : undefined} />
        </div>
      )}
      {over > 0 && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{over} class{over === 1 ? " is" : "es are"} over budget (highlighted below).</p>}

      {loading && !data ? <p className="p-4 text-sm text-gray-500">Loading report...</p>
        : failed ? <p className="p-4 text-sm text-red-600">{failed}</p>
        : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left text-xs uppercase text-gray-500">
                  <th className="p-2">Office / component</th>
                  <th className="p-2">Code</th>
                  <th className="p-2">Cost category</th>
                  <th className="p-2 text-right">Budget</th>
                  <th className="p-2 text-right">Spent</th>
                  <th className="p-2 text-right">Balance</th>
                  <th className="p-2 text-right">Used</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan={7} className="p-4 text-center text-gray-500">No classes to report.</td></tr>}
                {rows.map((r) => (
                  <tr key={r.id} className={`border-t ${r.over_budget ? "bg-red-50" : ""}`}>
                    <td className="p-2 text-xs">{componentName(r.component)}</td>
                    <td className="p-2">
                      <div className="font-mono">{r.code}</div>
                      {r.description && <div className="text-xs text-gray-500">{r.description}</div>}
                    </td>
                    <td className="p-2">{r.cost_category || <span className="text-gray-400">Not set</span>}</td>
                    <td className="p-2 text-right font-mono">{amount(r.budget)}</td>
                    <td className="p-2 text-right font-mono">{amount(r.spent)}</td>
                    <td className={`p-2 text-right font-mono ${Number(r.balance) < 0 ? "font-semibold text-red-700" : ""}`}>{amount(r.balance)}</td>
                    <td className="p-2 text-right">
                      {r.used_percent === null ? <span className="text-xs text-gray-400">No budget</span>
                        : <span className={r.over_budget ? "font-semibold text-red-700" : ""}>{r.used_percent}%{r.over_budget ? " (over)" : ""}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
              {rows.length > 0 && (
                <tfoot>
                  <tr className="border-t bg-gray-50 font-semibold">
                    <td className="p-2" colSpan={3}>Total</td>
                    <td className="p-2 text-right font-mono">{amount(totalBudget)}</td>
                    <td className="p-2 text-right font-mono">{amount(totalSpent)}</td>
                    <td className="p-2 text-right font-mono">{amount(totalBudget - totalSpent)}</td>
                    <td className="p-2 text-right">{totalBudget ? `${Math.round((totalSpent / totalBudget) * 1000) / 10}%` : ""}</td>
                  </tr>
                  {component === null && (
                    <tr className="border-t text-amber-800">
                      <td className="p-2" colSpan={4}>Spending without a class</td>
                      <td className="p-2 text-right font-mono">{amount(unclassified)}</td>
                      <td colSpan={2} />
                    </tr>
                  )}
                </tfoot>
              )}
            </table>
          </div>
        )}
    </div>
  );
}

function Stat({ label, value, tone, hint }: { label: string; value: string; tone?: "bad" | "warn"; hint?: string }) {
  return (
    <div className={`rounded-lg border p-3 ${tone === "bad" ? "border-red-200 bg-red-50" : tone === "warn" ? "border-amber-200 bg-amber-50" : ""}`}>
      <p className="text-xs uppercase text-gray-500">{label}</p>
      <p className="mt-1 font-mono text-lg font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-600">{hint}</p>}
    </div>
  );
}
