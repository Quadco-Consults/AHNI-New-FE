"use client";

/**
 * Certified Monthly Expenditure Report (CMER) that AHNi sends to its prime (ECEWS for ACE Cluster 5), laid
 * out as the ACE-5 template: general grant information, period and reference, expenditure per cost category
 * (project life budget tracker and annual costed work plan tracker) and the certification. The figures come
 * from the posted ledger and the project's approved budget; the annual work plan is typed in here.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DocumentPage, docMoney } from "@/components/documents/DocumentShell";

const CATEGORIES = ["Personnel Cost", "Fringe", "Travels", "Equipment", "Supplies", "Consultant", "Contractual", "Other Direct Cost", "Indirect Cost"];
const d = (v?: string | null) => (v ? `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}` : "");
const td = "border border-black px-1 py-0.5 align-top";
const tdr = "border border-black px-1 py-0.5 text-right align-top tabular-nums";
const lastMonth = () => {
  const t = new Date();
  const m = new Date(t.getFullYear(), t.getMonth() - 1, 1);
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
};

export default function CmerReportPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [form, setForm] = useState({ project_id: "", reporting_month: lastMonth(), sub_award_number: "", advance_liquidation_number: "", exchange_rates: "" });
  const [plan, setPlan] = useState<Record<string, string>>({});
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    AxiosWithToken.get("projects/?size=1000")
      .then((r) => setProjects(r.data?.data?.results || r.data?.results || []))
      .catch(() => setProjects([]));
  }, []);

  const run = async () => {
    if (!form.project_id) return toast.error("Choose the project.");
    setLoading(true);
    try {
      const annual = Object.fromEntries(Object.entries(plan).filter(([, v]) => v !== "").map(([k, v]) => [k, Number(v)]));
      const r = await AxiosWithToken.get("finance/reports/cmer-monthly/", {
        params: {
          project_id: form.project_id,
          reporting_month: form.reporting_month,
          sub_award_number: form.sub_award_number,
          advance_liquidation_number: form.advance_liquidation_number,
          annual_workplan: JSON.stringify(annual),
        },
      });
      setReport(r.data?.data || null);
    } catch (e: any) {
      setReport(null);
      toast.error(e?.response?.data?.message || "The report could not be produced.");
    } finally {
      setLoading(false);
    }
  };

  const gi = report?.general_information;
  const pr = report?.period_and_reference;
  const ex = report?.expenditure_reporting;
  const fy = ex?.financial_year_start ? `FY${String(Number(ex.financial_year_start.slice(0, 4)) + 1).slice(2)}` : "FY";
  const short = (projects.find((p) => String(p.id) === form.project_id)?.project_id || "").replace(/-/g, " ");
  const signers = report?.certification?.signature_blocks || [];

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="text-xl font-semibold">Reports to primes (CMER / FHI 360 SFR)</h1>
        <p className="text-sm text-gray-600">
          The monthly expenditure report AHNi certifies to the organisation it is a sub-recipient of, in that prime&apos;s
          layout: ECEWS&apos;s Certified Monthly Expenditure Report (ACE-5) or FHI 360&apos;s Subawardee Financial Report (PLANE).
        </p>
      </div>

      <div className="grid gap-3 rounded-md border bg-white p-4 sm:grid-cols-3 print:hidden">
        <div className="sm:col-span-3">
          <label className="text-sm">Project</label>
          <select className="mt-1 w-full rounded border px-2 py-2 text-sm" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
            <option value="">Choose the project</option>
            {projects.map((p: any) => <option key={p.id} value={String(p.id)}>{p.project_id} - {p.title}</option>)}
          </select>
        </div>
        <div><label className="text-sm">Reporting month</label><Input type="month" value={form.reporting_month} onChange={(e) => setForm({ ...form, reporting_month: e.target.value })} /></div>
        <div><label className="text-sm">Sub award / ID-FCO number</label><Input value={form.sub_award_number} placeholder="e.g. 72062022CA00007" onChange={(e) => setForm({ ...form, sub_award_number: e.target.value })} /></div>
        <div><label className="text-sm">Advance liquidation number</label><Input value={form.advance_liquidation_number} placeholder="e.g. 002/2026" onChange={(e) => setForm({ ...form, advance_liquidation_number: e.target.value })} /></div>
        <div className="sm:col-span-3"><label className="text-sm">Exchange rates (as printed)</label><Input value={form.exchange_rates} placeholder="e.g. 410, 700, 1100" onChange={(e) => setForm({ ...form, exchange_rates: e.target.value })} /></div>
        <div className="sm:col-span-3">
          <p className="text-sm">Annual costed work plan for the year, per category (₦)</p>
          <div className="mt-1 grid gap-2 sm:grid-cols-3">
            {CATEGORIES.map((c) => (
              <Input key={c} type="number" step="0.01" placeholder={c} value={plan[c] || ""} onChange={(e) => setPlan({ ...plan, [c]: e.target.value })} />
            ))}
          </div>
        </div>
        <div className="flex gap-2 sm:col-span-3">
          <Button onClick={run} disabled={loading}>{loading ? "Producing..." : "Produce report"}</Button>
          {report && <Button variant="outline" onClick={() => window.print()}>Print / Save as PDF</Button>}
        </div>
      </div>

      {report?.report_type === "FHI360_SUBAWARDEE" && <Fhi360Sfr r={report} />}

      {report && report.report_type !== "FHI360_SUBAWARDEE" && (
        <DocumentPage wide>
          <div className="text-center font-bold uppercase">{short} Certified Monthly Expenditure Report</div>

          <div className="mt-3 font-bold">GENERAL GRANT INFORMATION</div>
          <table className="text-[13px]">
            <tbody>
              {[
                ["Country:", gi?.country],
                ["Recipient:", gi?.recipient],
                ["Sub Award Number:", gi?.sub_award_number],
                ["Currency:", gi?.currency],
                ["Award Start Date:", d(gi?.award_start_date)],
                ["Award End Date:", d(gi?.award_end_date)],
                ["Exchange Rates:", form.exchange_rates],
              ].map(([k, v]) => <tr key={k}><td className="py-0.5 pr-8 font-bold">{k}</td><td>{v}</td></tr>)}
            </tbody>
          </table>

          <div className="mt-3 font-bold">Period and Reference Number of Reporting</div>
          <table className="text-[13px]">
            <tbody>
              <tr><td className="py-0.5 pr-8 font-bold">Reporting Period:</td><td className="pr-4">Beginning Date: {d(pr?.reporting_period?.beginning_date)}</td><td>Ending Date: {d(pr?.reporting_period?.ending_date)}</td></tr>
              <tr><td className="py-0.5 pr-8 font-bold">Advance Liquidation Number:</td><td colSpan={2}>{pr?.advance_liquidation_number}</td></tr>
              <tr><td className="py-0.5 pr-8 font-bold">Date Completed:</td><td colSpan={2}>{d(pr?.date_completed)}</td></tr>
            </tbody>
          </table>

          <div className="mt-3 font-bold">EXPENDITURE REPORTING PER COST CATEGORY</div>
          <table className="mt-1 w-full border-collapse text-[11px]">
            <thead>
              <tr>
                <th className={td} />
                <th className={`${td} text-center`} colSpan={4}>PROJECT LIFE BUDGET TRACKER</th>
                <th className={`${td} text-center`} colSpan={3}>ANNUAL COSTED WORKPLAN TRACKER</th>
                <th className={td} colSpan={2} />
              </tr>
              <tr>{["", "A", "B", "C", "D", "E", "F", "G", "", ""].map((x, i) => <th key={i} className={`${td} text-center`}>{x}</th>)}</tr>
              <tr>
                {["BUDGET COST CATEGORY", `${short} APPROVED BUDGET`, "CUMMULATIVE PREV. EXPENSES TO DATE", "CURRENT MONTH EXPENSES TO DATE (N)",
                  "REMAINING BALANCE ON BUDGET", "ANNUAL WORKPLAN (N)", "ANNUAL EXPENDITURE (N)", "REMAINING BALANCE FOR THE YEAR",
                  `"F" ${fy} Prev Exp`, `"B" LoP Prev Exp`].map((h) => <th key={h} className={`${td} font-bold`}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {(ex?.cost_categories || []).map((c: any) => (
                <tr key={c.budget_cost_category} className="doc-keep">
                  <td className={td}>{c.budget_cost_category}</td>
                  <td className={tdr}>{docMoney(c.project_life_tracker.ace_approved_budget)}</td>
                  <td className={tdr}>{docMoney(c.project_life_tracker.cumulative_prev_expenses)}</td>
                  <td className={tdr}>{docMoney(c.project_life_tracker.current_month_expenses)}</td>
                  <td className={tdr}>{docMoney(c.project_life_tracker.remaining_balance)}</td>
                  <td className={tdr}>{docMoney(c.annual_workplan_tracker.annual_workplan)}</td>
                  <td className={tdr}>{docMoney(c.annual_workplan_tracker.annual_expenditure)}</td>
                  <td className={tdr}>{docMoney(c.annual_workplan_tracker.remaining_balance_year)}</td>
                  <td className={tdr}>{docMoney(c.fy_prev_expenses)}</td>
                  <td className={tdr}>{docMoney(c.lop_prev_expenses + c.project_life_tracker.current_month_expenses)}</td>
                </tr>
              ))}
              <tr className="font-bold">
                <td className={td}>TOTAL</td>
                <td className={tdr}>{docMoney(ex?.project_life_totals?.ace_approved_budget)}</td>
                <td className={tdr}>{docMoney(ex?.project_life_totals?.cumulative_prev_expenses)}</td>
                <td className={tdr}>{docMoney(ex?.project_life_totals?.current_month_expenses)}</td>
                <td className={tdr}>{docMoney(ex?.project_life_totals?.remaining_balance)}</td>
                <td className={tdr}>{docMoney(ex?.annual_workplan_totals?.annual_workplan)}</td>
                <td className={tdr}>{docMoney(ex?.annual_workplan_totals?.annual_expenditure)}</td>
                <td className={tdr}>{docMoney(ex?.annual_workplan_totals?.remaining_balance_year)}</td>
                <td className={tdr}>{docMoney(ex?.fy_prev_total)}</td>
                <td className={tdr}>{docMoney((ex?.lop_prev_total || 0) + (ex?.project_life_totals?.current_month_expenses || 0))}</td>
              </tr>
            </tbody>
          </table>

          <div className="doc-keep mt-5">
            <div className="font-bold">2.&nbsp; CERTIFICATION</div>
            <p className="mt-1 text-[13px]">{report?.certification?.statement}</p>
            {signers.map((s: any) => (
              <div key={s.title} className="mt-6 grid grid-cols-12 items-end gap-2 text-[13px]">
                <div className="col-span-2 font-bold">{s.title}:</div>
                <div className="col-span-5">
                  <div className="min-h-[18px]">{s.signatory || ""}</div>
                  <div className="border-t border-black pt-0.5">{s.role}</div>
                </div>
                <div className="col-span-3"><div className="border-t border-black pt-0.5">(Signature)</div></div>
                <div className="col-span-2"><div className="border-t border-black pt-0.5">(Date)</div></div>
              </div>
            ))}
          </div>
        </DocumentPage>
      )}
    </div>
  );
}


/** FHI 360's Subawardee Financial Report (the PLANE template): header, I. Budget Analysis, II. Summary of
 * Funds, III. Certification and Approvals. */
function Fhi360Sfr({ r }: { r: any }) {
  const h = r.header || {};
  const b = r.budget_analysis || {};
  const f = r.summary_of_funds || {};
  const sig = r.certification?.signature_blocks || [];
  const cols = ["current_obligation", "total_expenses_previously_reported", "expended_this_reporting_period", "total_expended_to_date", "obligated_funds_remaining"];
  return (
    <DocumentPage wide>
      <div className="text-center text-[16px] font-bold">{r.report_title}</div>
      <p className="mt-1 text-center text-[12px]">This report must be submitted to FHI 360 in accordance with the terms of the subaward.</p>
      <table className="mt-3 w-full text-[13px]">
        <tbody>
          <tr><td className="font-bold">Submit report to:</td><td>{h.submit_report_to}</td><td className="font-bold">Reporting Cycle:</td><td>{h.reporting_cycle}</td></tr>
          <tr><td className="font-bold">ID/FCO No.</td><td>{h.idfco_number}</td><td className="font-bold">Reporting Period</td><td>{h.reporting_period}</td></tr>
          <tr><td className="font-bold">Subaward Start Date</td><td>{d(h.subaward_start_date)}</td><td className="font-bold">Today&apos;s Date</td><td>{d(h.todays_date)}</td></tr>
          <tr><td className="font-bold">Subaward End Date</td><td>{d(h.subaward_end_date)}</td><td className="font-bold">Currency:</td><td>{h.currency}</td></tr>
          <tr><td className="font-bold">Subawardee Name</td><td colSpan={3}>{h.subawardee_name}</td></tr>
          <tr><td className="font-bold">Subaward Title:</td><td colSpan={3}>{h.subaward_title}</td></tr>
        </tbody>
      </table>

      <table className="mt-4 w-full border-collapse text-[12px]">
        <thead>
          <tr>
            <th className={`${td} text-left`}>I.&nbsp; Budget Analysis</th>
            {["Current Obligation", "Total Expenses Previously Reported", "Expended This Reporting Period", "Total Expended to Date", "Obligated Funds Remaining"].map((x) => (
              <th key={x} className={`${td} text-right`}>{x}</th>
            ))}
          </tr>
          <tr><td className={td}>Amendment # {b.amendment_number || ""}</td><td className={tdr}>{b.amendment_number || ""}</td><td className={td} colSpan={4} /></tr>
        </thead>
        <tbody>
          {(b.cost_categories || []).map((row: any) => (
            <tr key={row.cost_category} className="doc-keep">
              <td className={td}>{row.cost_category}</td>
              {cols.map((k) => <td key={k} className={tdr}>{docMoney(row[k])}</td>)}
            </tr>
          ))}
          <tr className="font-bold">
            <td className={td}>TOTAL</td>
            {cols.map((k) => <td key={k} className={tdr}>{docMoney(b.totals?.[k])}</td>)}
          </tr>
        </tbody>
      </table>
      <p className="mt-1 text-[12px]">{r.note}</p>

      <div className="doc-keep mt-4">
        <div className="font-bold">II.&nbsp; Summary of Funds</div>
        <table className="mt-1 text-[13px]">
          <tbody>
            {[
              ["Funds Previously Received", f.funds_previously_received],
              ["Funds Received this Period", f.funds_received_this_period],
              ["Total Funds Received from FHI 360", f.total_funds_received_from_fhi360],
              ["Total Amount Expended", f.total_amount_expended],
              ["Balance on Hand", f.balance_on_hand],
              ["Total Interest Earned", f.total_interest_earned],
            ].map(([k, v]) => (
              <tr key={k as string}><td className="py-0.5 pr-10">{k}</td><td className="text-right tabular-nums">{docMoney(v)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="doc-keep mt-5">
        <div className="font-bold">III.&nbsp; Certification and Approvals</div>
        <p className="mt-1 text-[13px]">{r.certification?.certification_statement}</p>
        {sig.map((s: any) => (
          <div key={s.title} className="mt-6 text-[13px]">
            <div className="font-bold">{s.title}:</div>
            <div className="mt-2 grid grid-cols-12 gap-2">
              <div className="col-span-6"><div className="min-h-[18px]">{s.typed_name_title || ""}</div><div className="border-t border-black">Typed name, Title</div></div>
              <div className="col-span-4"><div className="min-h-[18px]" /><div className="border-t border-black">Signature</div></div>
              <div className="col-span-2"><div className="min-h-[18px]" /><div className="border-t border-black">Date</div></div>
            </div>
          </div>
        ))}
      </div>
    </DocumentPage>
  );
}
