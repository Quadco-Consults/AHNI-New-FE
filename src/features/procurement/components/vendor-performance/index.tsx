"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Card from "@/components/Card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useGetAllVendorEvaluations } from "@/features/procurement/controllers/vendorPerformanceEvaluationController";

/**
 * Vendor evaluation, on one page (Manual 4.20: every supplier AHNi used is rated once a year and low
 * performers are dropped). The suppliers used in the last 12 months and where each stands, then
 * every evaluation with its score, the evaluator's recommendation and the supervisor's decision.
 * It replaces three pages that read the same evaluations: this list, an "evaluation dashboard" and
 * "performance analytics".
 */

const day = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : t.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const DECISION: Record<string, { label: string; cls: string }> = {
  RETAIN: { label: "Retain", cls: "bg-green-100 text-green-800" },
  ON_PROBATION: { label: "On probation", cls: "bg-amber-100 text-amber-800" },
  BARRED: { label: "Barred", cls: "bg-red-100 text-red-800" },
};
const STATE: Record<string, string> = {
  Due: "bg-red-100 text-red-800",
  "In progress": "bg-blue-100 text-blue-800",
  Evaluated: "bg-green-100 text-green-800",
};
const STATUS: Record<string, string> = {
  PENDING: "Waiting for scores",
  IN_PROGRESS: "Waiting for supervisor",
  COMPLETED: "Completed",
};

function Pill({ text, cls }: { text: string; cls: string }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{text}</span>;
}

function Tile({ label, value, tone = "text-gray-900" }: { label: string; value: any; tone?: string }) {
  return (
    <div className="rounded-xl border bg-white p-4">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`text-2xl font-semibold ${tone}`}>{value}</div>
    </div>
  );
}

export default function VendorPerformance() {
  const [search, setSearch] = useState("");
  const { data: evalData, isLoading } = useGetAllVendorEvaluations({ size: 500 } as any);
  const { data: due, isLoading: dueLoading } = useQuery<any>({
    queryKey: ["vendor-evaluation-due"],
    queryFn: async () => {
      const r = await AxiosWithToken.get("procurements/vendor-evaluation/due/");
      return r.data?.data ?? r.data;
    },
  });

  const suppliers: any[] = due?.suppliers || [];
  const evaluations: any[] = ((evalData as any)?.data?.results ?? (evalData as any)?.results ?? []) as any[];
  const q = search.trim().toLowerCase();
  const shownEvaluations = q
    ? evaluations.filter((e) => `${e?.vendor?.name} ${e?.service} ${e?.location_of_service}`.toLowerCase().includes(q))
    : evaluations;
  const shownSuppliers = q ? suppliers.filter((s) => String(s.vendor_name).toLowerCase().includes(q)) : suppliers;

  const count = (k: string) => suppliers.filter((s) => s.state === k).length;
  const covered = suppliers.length ? Math.round((count("Evaluated") * 100) / suppliers.length) : 0;
  const decided = evaluations.filter((e) => e.status === "COMPLETED");
  const byDecision = (k: string) => decided.filter((e) => e.supervisor_recommendation === k).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Vendor evaluation</h1>
          <p className="text-sm text-gray-600">Every supplier used is rated once a year; low performers are dropped (Manual 4.20).</p>
        </div>
        <div className="flex items-center gap-2">
          <Input placeholder="Search supplier or service" value={search} onChange={(e) => setSearch(e.target.value)} className="w-64" />
          <Link href="/dashboard/procurement/vendor-performance/form">
            <Button><Plus size={18} /> New evaluation</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <Tile label="Suppliers used (12 months)" value={suppliers.length} />
        <Tile label="Due for evaluation" value={count("Due")} tone={count("Due") ? "text-red-700" : "text-gray-900"} />
        <Tile label="In progress" value={count("In progress")} />
        <Tile label="Evaluated this year" value={`${count("Evaluated")} (${covered}%)`} tone="text-green-700" />
        <Tile label="Retained / on probation" value={`${byDecision("RETAIN")} / ${byDecision("ON_PROBATION")}`} />
        <Tile label="Barred" value={byDecision("BARRED")} tone={byDecision("BARRED") ? "text-red-700" : "text-gray-900"} />
      </div>

      <Card className="space-y-3">
        <div>
          <h3 className="font-semibold text-gray-900">Suppliers to evaluate</h3>
          <p className="text-xs text-gray-500">Suppliers with an approved purchase order, service order or contract in the last 12 months.</p>
        </div>
        {dueLoading ? (
          <p className="text-sm text-gray-500">Loading...</p>
        ) : shownSuppliers.length === 0 ? (
          <p className="text-sm text-gray-500">No supplier was used in the last 12 months.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="py-2 pr-3 font-medium">Supplier</th>
                  <th className="py-2 pr-3 font-medium">Used for</th>
                  <th className="py-2 pr-3 font-medium">Last used</th>
                  <th className="py-2 pr-3 font-medium">Last evaluation</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {shownSuppliers.map((s) => (
                  <tr key={s.vendor_id} className="border-b last:border-0">
                    <td className="py-2 pr-3 font-medium">{s.vendor_name}</td>
                    <td className="py-2 pr-3 text-gray-600">{s.examples.join(", ")}{s.orders > s.examples.length ? ` and ${s.orders - s.examples.length} more` : ""}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{day(s.last_used)}</td>
                    <td className="py-2 pr-3">
                      {s.last_evaluation ? (
                        <Link className="text-blue-700 hover:underline" href={`/dashboard/procurement/vendor-performance/${s.last_evaluation.id}`}>
                          {s.last_evaluation.score} / {s.last_evaluation.max || 30} · {DECISION[s.last_evaluation.decision]?.label || "-"} · to {day(s.last_evaluation.period_end)}
                        </Link>
                      ) : <span className="text-gray-400">Never</span>}
                    </td>
                    <td className="py-2 pr-3"><Pill text={s.state} cls={STATE[s.state] || "bg-gray-100 text-gray-700"} /></td>
                    <td className="py-2 text-right">
                      {s.state === "Due" ? (
                        <Link href={`/dashboard/procurement/vendor-performance/form?vendor=${s.vendor_id}`}>
                          <Button size="sm">Start evaluation</Button>
                        </Link>
                      ) : s.open_evaluation_id ? (
                        <Link className="text-sm text-blue-700 hover:underline" href={`/dashboard/procurement/vendor-performance/${s.open_evaluation_id}`}>Open</Link>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <h3 className="font-semibold text-gray-900">Evaluations</h3>
        {isLoading ? (
          <p className="text-sm text-gray-500">Loading...</p>
        ) : shownEvaluations.length === 0 ? (
          <p className="text-sm text-gray-500">No evaluations yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="py-2 pr-3 font-medium">Supplier</th>
                  <th className="py-2 pr-3 font-medium">Service</th>
                  <th className="py-2 pr-3 font-medium">Period</th>
                  <th className="py-2 pr-3 font-medium text-right">Score</th>
                  <th className="py-2 pr-3 font-medium">Evaluator</th>
                  <th className="py-2 pr-3 font-medium">Supervisor&apos;s decision</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {shownEvaluations.map((e) => (
                  <tr key={e.id} className="border-b last:border-0">
                    <td className="py-2 pr-3">
                      <Link className="font-medium text-blue-700 hover:underline" href={`/dashboard/procurement/vendor-performance/${e.id}`}>{e?.vendor?.name}</Link>
                    </td>
                    <td className="py-2 pr-3 text-gray-600">{e.service}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{day(e.reviewed_period_start)} to {day(e.reviewed_period_end)}</td>
                    <td className="py-2 pr-3 text-right whitespace-nowrap">{e.status === "PENDING" ? "-" : `${Number(e.total_score)} / ${e.max_score || 30}`}</td>
                    <td className="py-2 pr-3">{(e.evaluators || []).map((p: any) => p?.name).filter(Boolean).join(", ")}</td>
                    <td className="py-2 pr-3">
                      {e.status === "COMPLETED" && DECISION[e.supervisor_recommendation]
                        ? <Pill text={DECISION[e.supervisor_recommendation].label} cls={DECISION[e.supervisor_recommendation].cls} />
                        : <span className="text-gray-400">-</span>}
                    </td>
                    <td className="py-2 text-gray-700">{e.status_display || STATUS[e.status] || e.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
