"use client";

/**
 * Programs report: per work plan budget, spending (charged to its activities, and all project
 * spending), outputs achieved; fund requests by approval stage; supervision plan progress; travel
 * requests by status. (The menu showed a procurement placeholder with made-up figures.)
 */
import { useEffect, useState } from "react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

const naira = (v: any) =>
  `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
const pct = (v: any) => (v === null || v === undefined ? "—" : `${v}%`);

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-lg border bg-white p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </div>
  );
}

export default function ProgramsReport() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [years, setYears] = useState<any[]>([]);
  const [fy, setFy] = useState("");

  useEffect(() => {
    AxiosWithToken.get("config/financial-year/", { params: { page: 1, size: 100 } })
      .then((r: any) => setYears(r?.data?.data?.results || r?.data?.results || []))
      .catch(() => setYears([]));
  }, []);

  useEffect(() => {
    setData(null);
    setError(null);
    AxiosWithToken.get("programs/reports/summary/", { params: fy ? { financial_year: fy } : {} })
      .then((r: any) => setData(r?.data?.data))
      .catch((e: any) => setError(e?.response?.data?.message || "Could not load the report."));
  }, [fy]);

  const t = data?.totals;

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Programs Report</h1>
          <p className="text-sm text-gray-500">
            Work plan budgets against spending and outputs, fund requests and supervision coverage.
          </p>
        </div>
        <select className="rounded-md border px-3 py-2 text-sm" value={fy} onChange={(e) => setFy(e.target.value)}>
          <option value="">All financial years</option>
          {years.map((y: any) => (
            <option key={y.id} value={y.id}>{y.year}</option>
          ))}
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!data && !error && <p className="text-sm text-gray-500">Loading…</p>}

      {t && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Tile label="Work plan budget" value={naira(t.budget_ngn)} note={`${t.work_plans} work plans`} />
          <Tile label="Spent on planned activities" value={naira(t.spent_ngn)} note={`burn rate ${pct(t.burn_rate)}`} />
          <Tile label="Fund requests approved (HQ)" value={naira(t.fund_requests_approved_ngn)} note={`${t.fund_requests} requests in all`} />
          <Tile label="Supervision visits completed" value={`${t.completed_visits} / ${t.planned_visits}`} note="from annual supervision plans" />
        </div>
      )}

      {data && (
        <>
          <section className="rounded-lg border bg-white">
            <h2 className="border-b p-3 font-semibold">Work plans: budget, spending and outputs</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left">
                  <tr>
                    <th className="p-2">Project</th><th className="p-2">FY</th><th className="p-2 text-right">Activities</th>
                    <th className="p-2 text-right">Budget</th><th className="p-2 text-right">Spent on activities</th>
                    <th className="p-2 text-right">Burn</th><th className="p-2 text-right">All project spending</th>
                    <th className="p-2 text-right">Not charged to an activity</th><th className="p-2 text-right">Outputs</th>
                  </tr>
                </thead>
                <tbody>
                  {data.projects.map((p: any) => (
                    <tr key={p.work_plan} className="border-t">
                      <td className="p-2"><span className="font-medium">{p.project_code}</span> <span className="text-gray-500">{p.project_title}</span></td>
                      <td className="p-2">{p.financial_year || "—"}</td>
                      <td className="p-2 text-right">{p.activities}</td>
                      <td className="p-2 text-right">{naira(p.budget_ngn)}</td>
                      <td className="p-2 text-right">{naira(p.spent_ngn)}</td>
                      <td className="p-2 text-right">{pct(p.burn_rate)}</td>
                      <td className="p-2 text-right">{naira(p.project_spent_ngn)}</td>
                      <td className={`p-2 text-right ${Number(p.unattributed_ngn) > 0 ? "text-amber-700" : ""}`}>{naira(p.unattributed_ngn)}</td>
                      <td className="p-2 text-right">{p.outputs_planned ? `${p.outputs_achieved} / ${p.outputs_planned} (${pct(p.output_rate)})` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="p-3 text-xs text-gray-500">
              Spending is charged to an activity when the payment carries its activity code; the rest shows as
              not charged to an activity.
            </p>
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            <section className="rounded-lg border bg-white">
              <h2 className="border-b p-3 font-semibold">Fund requests by stage</h2>
              <table className="w-full text-sm">
                <tbody>
                  {data.fund_requests.map((r: any) => (
                    <tr key={r.status} className="border-t">
                      <td className="p-2">{r.label}</td><td className="p-2 text-right">{r.count}</td>
                      <td className="p-2 text-right">{naira(r.amount_ngn)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section className="rounded-lg border bg-white">
              <h2 className="border-b p-3 font-semibold">Annual supervision plans</h2>
              <table className="w-full text-sm">
                <tbody>
                  {data.supervision.map((s: any) => (
                    <tr key={s.plan} className="border-t">
                      <td className="p-2">{s.title} <span className="text-gray-500">{s.financial_year}</span></td>
                      <td className="p-2 text-right">{s.completed} / {s.planned_visits}</td>
                      <td className="p-2 text-right">{pct(s.completion_rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section className="rounded-lg border bg-white">
              <h2 className="border-b p-3 font-semibold">Travel requests by status</h2>
              <table className="w-full text-sm">
                <tbody>
                  {data.travel_requests.map((r: any) => (
                    <tr key={r.status} className="border-t">
                      <td className="p-2">{r.label}</td><td className="p-2 text-right">{r.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
