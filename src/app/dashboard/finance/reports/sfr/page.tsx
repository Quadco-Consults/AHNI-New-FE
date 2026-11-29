"use client";

/**
 * Donor / Sub-awardee Financial Report (SFR) for a project, in the layout of the ViiV and ACE-5
 * templates: by cost category and by budget line - approved budget, previously reported, this period,
 * to date, remaining, % spent - with the funds summary. Download as CSV (opens in Excel).
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const money = (v: any) => (Number(v) || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = new Date();
// local date (toISOString shifts midnight in Lagos back a day)
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function ReportTable({ title, rows, total, showCategory }: { title: string; rows: any[]; total?: any; showCategory?: boolean }) {
  return (
    <div className="space-y-2">
      <h3 className="font-semibold">{title}</h3>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left">
              <th className="p-2">{showCategory ? "Budget line" : "Cost category"}</th>
              {showCategory && <th className="p-2">Cost category</th>}
              <th className="p-2 text-right">Approved budget</th>
              <th className="p-2 text-right">Previously reported</th>
              <th className="p-2 text-right">This period</th>
              <th className="p-2 text-right">To date</th>
              <th className="p-2 text-right">Remaining</th>
              <th className="p-2 text-right">% spent</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t">
                <td className="p-2">{r.label}</td>
                {showCategory && <td className="p-2">{r.category}</td>}
                <td className="p-2 text-right font-mono">{money(r.budget)}</td>
                <td className="p-2 text-right font-mono">{money(r.previously_reported)}</td>
                <td className="p-2 text-right font-mono">{money(r.this_period)}</td>
                <td className="p-2 text-right font-mono">{money(r.to_date)}</td>
                <td className={`p-2 text-right font-mono ${Number(r.remaining) < 0 ? "text-red-600" : ""}`}>{money(r.remaining)}</td>
                <td className="p-2 text-right">{r.percent_spent ?? "-"}{r.percent_spent ? "%" : ""}</td>
              </tr>
            ))}
            {total && (
              <tr className="border-t bg-gray-50 font-semibold">
                <td className="p-2" colSpan={showCategory ? 2 : 1}>TOTAL</td>
                <td className="p-2 text-right font-mono">{money(total.budget)}</td>
                <td className="p-2 text-right font-mono">{money(total.previously_reported)}</td>
                <td className="p-2 text-right font-mono">{money(total.this_period)}</td>
                <td className="p-2 text-right font-mono">{money(total.to_date)}</td>
                <td className="p-2 text-right font-mono">{money(total.remaining)}</td>
                <td className="p-2 text-right">{total.percent_spent ?? "-"}{total.percent_spent ? "%" : ""}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ProjectSFRPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState("");
  const [from, setFrom] = useState(iso(new Date(today.getFullYear(), today.getMonth(), 1)));
  const [to, setTo] = useState(iso(today));
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    AxiosWithToken.get("projects/?size=1000")
      .then((r) => setProjects(r.data?.data?.results || r.data?.results || []))
      .catch(() => setProjects([]));
  }, []);

  const run = async () => {
    if (!projectId) return toast.error("Choose a project.");
    setLoading(true);
    try {
      const r = await AxiosWithToken.get(`finance/reports/sfr/?project_id=${projectId}&date_from=${from}&date_to=${to}`);
      setReport(r.data?.data ?? r.data);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "The report could not be generated.");
    } finally {
      setLoading(false);
    }
  };

  const downloadCsv = () => {
    if (!report) return;
    const q = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["Cost category / budget line", "Approved budget", "Previously reported", "This period", "To date", "Remaining", "% spent"];
    const rowsOf = (rows: any[]) => rows.map((r) => [r.label, r.budget, r.previously_reported, r.this_period, r.to_date, r.remaining, r.percent_spent ?? ""]);
    const lines = [
      [`Sub-awardee Financial Report - ${report.project.project_id} ${report.project.title}`],
      [`FCO: ${report.project.fco || "-"}`, `Period: ${report.period.start} to ${report.period.end}`, `Currency: ${report.project.currency}`],
      [],
      ["I. Budget analysis by cost category"], head, ...rowsOf(report.by_cost_category),
      ["TOTAL", report.total.budget, report.total.previously_reported, report.total.this_period, report.total.to_date, report.total.remaining, report.total.percent_spent ?? ""],
      [],
      ["By budget line"], head, ...rowsOf(report.by_budget_line),
      [],
      ["II. Summary of funds"],
      [`Award (${(report.funds as any).award_currency || "USD"})`, report.funds.award],
      [`Obligated by donor (${(report.funds as any).award_currency || "USD"})`, report.funds.obligated_to_date],
      [`Received from donor (${(report.funds as any).award_currency || "USD"})`, report.funds.received_to_date],
      ["Received from donor (NGN, as booked)", (report.funds as any).received_to_date_ngn],
      ["Spent (NGN)", report.funds.spent_to_date],
      [`Spent (${(report.funds as any).award_currency || "USD"}, at the rate received)`, (report.funds as any).spent_to_date_award_currency],
      ["Cash on hand (NGN)", report.funds.cash_on_hand],
    ];
    const csv = lines.map((l) => l.map(q).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `SFR_${report.project.project_id}_${report.period.start}_${report.period.end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Donor financial report (SFR)</h1>
        <p className="text-sm text-gray-600">Budget against spending by cost category and budget line, as in the donor templates.</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full max-w-md">
          <label className="text-sm font-medium">Project</label>
          <select className="mt-1 h-10 w-full rounded-md border px-3 text-sm" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Choose a project</option>
            {projects.map((p: any) => <option key={p.id} value={String(p.id)}>{p.project_id} - {p.title}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">From</label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="text-sm font-medium">To</label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <Button type="button" onClick={run} disabled={loading}>{loading ? "Generating…" : "Generate"}</Button>
        {report && (
          <Button type="button" variant="outline" onClick={downloadCsv}>
            <Download className="mr-1 h-4 w-4" /> Download (Excel/CSV)
          </Button>
        )}
      </div>

      {report && (
        <div className="space-y-6">
          {/* Money in: award -> donor obligation -> disbursements received (award currency), then the
              naira books: received at its booked naira value, spent, and cash on hand */}
          <div className="grid gap-3 md:grid-cols-4">
            {(() => {
              const f: any = report.funds;
              const cur = f.award_currency || "USD";
              const sym = cur === "NGN" ? "₦" : cur === "USD" ? "$" : `${cur} `;
              const cards: [string, any, string, string?][] = [
                ["Award", f.award, sym],
                ["Obligated by donor", f.obligated_to_date, sym, f.unobligated_award ? `not yet obligated: ${sym}${money(f.unobligated_award)}` : undefined],
                ["Received from donor", f.received_to_date, sym, f.received_to_date_ngn ? `booked at ₦${money(f.received_to_date_ngn)}${f.average_rate_received ? ` (avg ₦${money(f.average_rate_received)}/${cur})` : ""}` : undefined],
                ["Spent", f.spent_to_date, "₦", f.spent_to_date_award_currency ? `≈ ${sym}${money(f.spent_to_date_award_currency)} at the rate received` : undefined],
                ["Cash on hand (books)", f.cash_on_hand, "₦"],
              ];
              return cards.map(([k, v, unit, note]) => (
                <div key={k} className="rounded-lg border p-3">
                  <p className="text-xs text-gray-500">{k}</p>
                  <p className="font-mono text-lg font-semibold">{unit}{money(v)}</p>
                  {note && <p className="text-xs text-gray-500">{note}</p>}
                </div>
              ));
            })()}
          </div>
          {Number(report.funds.unbudgeted_spend) > 0 && (
            <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
              ₦{money(report.funds.unbudgeted_spend)} of spending is not linked to a budget line. Add the project's budget lines (or give
              the payments an activity / budget line code) so it is reported under the right cost category.
            </p>
          )}
          <ReportTable title="I. Budget analysis by cost category" rows={report.by_cost_category} total={report.total} />
          <ReportTable title="By budget line" rows={report.by_budget_line} showCategory />
        </div>
      )}
    </div>
  );
}
