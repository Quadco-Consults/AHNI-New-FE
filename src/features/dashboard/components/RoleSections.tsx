"use client";

/**
 * Role-based dashboard sections.
 *  - MyWorkBand: for everyone - approvals waiting on me (same sources as the Tasks page) and my trips.
 *  - DirectorView: for the MD, directors, chiefs of party and admins - project portfolio (budget,
 *    obligated, disbursed, spent), PEPFAR targets against results, fund requests by stage, office cash.
 */
import Link from "next/link";
import { useMemo } from "react";
import { useQuery, useQueries } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, ClipboardList, Plane, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import StatusBadge from "@/components/StatusBadge";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useTasksAndApprovals, isTaskOverdue } from "@/hooks/useTasksAndApprovals";
import { formatLabel } from "@/utils/formatLabel";

// API responses come as {data: {results}}, {results}, {data: [...]} or [...]
const rows = (res: any): any[] => {
  const d = res?.data;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.results)) return d.results;
  if (Array.isArray(d?.data?.results)) return d.data.results;
  if (Array.isArray(d?.data)) return d.data;
  return [];
};
const get = (url: string, params?: Record<string, unknown>) => AxiosWithToken.get(url, { params }).then(rows).catch(() => []);

const money = (v: number, currency = "USD") => {
  const symbol = currency === "NGN" ? "₦" : currency === "USD" ? "$" : `${currency} `;
  const abs = Math.abs(v);
  const text = abs >= 1e9 ? `${(v / 1e9).toFixed(2)}bn` : abs >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : abs >= 1e3 ? `${(v / 1e3).toFixed(1)}k` : v.toFixed(0);
  return `${symbol}${text}`;
};
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

export const isLeadershipUser = (user: any, isAdmin?: boolean) => {
  if (isAdmin) return true;
  const name = String(user?.position?.name || user?.position?.title || user?.position || "").toLowerCase();
  return /director|managing director|^md\b|chief of party/.test(name);
};

// ---------------------------------------------------------------------------------------------
export function MyWorkBand({ firstName, userId }: { firstName?: string; userId?: string }) {
  const { tasks, isLoading } = useTasksAndApprovals();
  // trips I travel on (team member rows) or created, with their dates from the travel request list
  const { data: trips = [], isLoading: tripsLoading } = useQuery({
    queryKey: ["dashboard-my-trips", userId],
    queryFn: async () => {
      const [mine, visits] = await Promise.all([
        get("/programs/site-visit-team-members/my_visits/", { size: 200 }),
        get("/programs/site-visits/", { size: 200 }),
      ]);
      const ids = new Set((mine as any[]).map((m) => String(m.site_visit?.id || m.site_visit)));
      return (visits as any[]).filter((v) => ids.has(String(v.id)) || String(v.created_by?.id || v.created_by) === String(userId));
    },
    staleTime: 60_000,
  });

  const pending = tasks.filter((t) => t.status === "pending" || t.status === "in_review");
  const overdue = pending.filter((t) => isTaskOverdue(t));
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = (trips as any[])
    .filter((t) => (t.end_date || t.start_date || "") >= today)
    .sort((a, b) => String(a.start_date).localeCompare(String(b.start_date)))
    .slice(0, 4);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="p-5 lg:col-span-2">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-[#0C2957]" />
            <h2 className="font-semibold text-gray-900">Waiting for me</h2>
            {!isLoading && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">{pending.length}</span>
            )}
            {overdue.length > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                <AlertTriangle className="h-3 w-3" /> {overdue.length} overdue
              </span>
            )}
          </div>
          <Link href="/dashboard/global-hub/tasks" className="text-sm font-medium text-[#FD4A36] hover:underline">All tasks</Link>
        </div>
        {isLoading ? (
          <p className="py-6 text-center text-sm text-gray-500">Loading your approvals...</p>
        ) : pending.length === 0 ? (
          <div className="flex items-center gap-2 py-6 justify-center text-sm text-gray-600">
            <CheckCircle2 className="h-4 w-4 text-green-600" /> Nothing is waiting for you{firstName ? `, ${firstName}` : ""}.
          </div>
        ) : (
          <ul className="divide-y">
            {pending.slice(0, 6).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">{t.title}</p>
                  <p className="truncate text-xs text-gray-500">
                    {[t.step, t.requestor, t.amount ? `₦${Number(t.amount).toLocaleString()}` : null].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isTaskOverdue(t) && <span className="text-xs font-medium text-red-600">Overdue</span>}
                  {(t.detailsUrl || t.approvalUrl) && (
                    <Link href={(t.detailsUrl || t.approvalUrl) as string} className="flex items-center text-sm font-medium text-[#0C2957] hover:underline">
                      Open <ChevronRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Plane className="h-5 w-5 text-[#0C2957]" />
            <h2 className="font-semibold text-gray-900">My trips</h2>
          </div>
          <Link href="/dashboard/programs/plan/site-visit" className="text-sm font-medium text-[#FD4A36] hover:underline">Travel</Link>
        </div>
        {tripsLoading ? (
          <p className="py-6 text-center text-sm text-gray-500">Loading...</p>
        ) : upcoming.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-600">No upcoming trips.</p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((t: any) => (
              <li key={t.id} className="text-sm">
                <p className="font-medium text-gray-900 truncate">{t.title || t.purpose || t.location_name || "Trip"}</p>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{t.start_date}{t.end_date && t.end_date !== t.start_date ? ` – ${t.end_date}` : ""}</span>
                  <StatusBadge status={t.status_display || t.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
const KEY_INDICATORS = ["HTS_TST", "TX_NEW", "TX_CURR", "TX_PVLS_N"];

export function DirectorView({ projects }: { projects: any[] }) {
  const active = useMemo(() => projects.filter((p) => p.status === "IN_PROGRESS"), [projects]);

  const disbursementQueries = useQueries({
    queries: active.map((p) => ({
      queryKey: ["dashboard-disbursements", p.id],
      queryFn: () => get(`/projects/${p.id}/disbursements/`, { size: 200 }),
      staleTime: 5 * 60_000,
    })),
  });
  const disbursed: Record<string, number> = {};
  active.forEach((p, i) => {
    disbursed[p.id] = (disbursementQueries[i]?.data as any[] | undefined || []).reduce((s, d) => s + Number(d.amount || 0), 0);
  });

  const { data: targets = [] } = useQuery({
    queryKey: ["dashboard-targets"],
    queryFn: () => get("/projects/project-targets/", { size: 500 }),
    staleTime: 5 * 60_000,
  });
  const { data: fundRequests = [] } = useQuery({
    queryKey: ["dashboard-fund-requests-all"],
    queryFn: () => get("/programs/fund-requests/", { size: 500 }),
    staleTime: 60_000,
  });
  const { data: balances = [] } = useQuery({
    queryKey: ["dashboard-office-balances"],
    queryFn: () => get("/programs/location-fund-allocations/", { size: 500 }),
    staleTime: 60_000,
  });

  const portfolio = active
    .map((p) => {
      const budget = Number(p.budget || 0);
      const obligated = Number(p.total_obligation_amount || 0);
      const spent = Number(p.total_expenditure_amount || 0);
      return { p, budget, obligated, spent, disb: disbursed[p.id] || 0 };
    })
    .sort((a, b) => b.budget - a.budget);
  const totals = portfolio.reduce(
    (t, r) => ({ budget: t.budget + r.budget, obligated: t.obligated + r.obligated, disb: t.disb + r.disb, spent: t.spent + r.spent }),
    { budget: 0, obligated: 0, disb: 0, spent: 0 }
  );

  const pepfar = (targets as any[]).filter((t) => KEY_INDICATORS.includes(t.indicator_code || t.indicator?.code));
  const titleOf: Record<string, string> = Object.fromEntries(projects.map((p) => [String(p.id), p.title]));
  const byProject: Record<string, any[]> = {};
  pepfar.forEach((t) => {
    const key = titleOf[String(t.project?.id || t.project)] || t.project_title || "Project";
    (byProject[key] = byProject[key] || []).push(t);
  });

  const stageCounts = (fundRequests as any[]).reduce((acc: Record<string, number>, r: any) => {
    const s = r.status_display || formatLabel(r.status || "Unknown");
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-semibold text-gray-900">Project portfolio</h2>
          <Link href="/dashboard/projects" className="text-sm font-medium text-[#FD4A36] hover:underline">All projects</Link>
        </div>
        <p className="text-xs text-gray-500 mb-3">Active awards: budget, obligated by the donor, received (disbursed) and spent.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="py-2 pr-3">Project</th>
                <th className="py-2 pr-3 text-right">Budget</th>
                <th className="py-2 pr-3 text-right">Obligated</th>
                <th className="py-2 pr-3 text-right">Received</th>
                <th className="py-2 pr-3 text-right">Spent</th>
                <th className="py-2 w-40">Received of obligated</th>
              </tr>
            </thead>
            <tbody>
              {portfolio.map(({ p, budget, obligated, spent, disb }) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="py-2 pr-3">
                    <Link href={`/dashboard/projects/${p.id}`} className="font-medium text-gray-900 hover:underline">{p.title}</Link>
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums">{money(budget, p.currency)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{money(obligated, p.currency)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{money(disb, p.currency)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{money(spent, p.currency)}</td>
                  <td className="py-2">
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 rounded-full bg-gray-100">
                        <div className="h-2 rounded-full bg-[#0C2957]" style={{ width: `${Math.min(pct(disb, obligated), 100)}%` }} />
                      </div>
                      <span className="w-9 text-right text-xs tabular-nums text-gray-600">{pct(disb, obligated)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className="py-2 pr-3">Total ({portfolio.length} active)</td>
                <td className="py-2 pr-3 text-right tabular-nums">{money(totals.budget)}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{money(totals.obligated)}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{money(totals.disb)}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{money(totals.spent)}</td>
                <td className="py-2 text-xs text-gray-600">{pct(totals.disb, totals.obligated)}% of obligated received</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 lg:col-span-2">
          <h2 className="font-semibold text-gray-900 mb-1">PEPFAR results against targets</h2>
          <p className="text-xs text-gray-500 mb-3">Testing (HTS_TST), new on treatment (TX_NEW), on treatment (TX_CURR), virally suppressed (TX_PVLS).</p>
          {Object.keys(byProject).length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-600">No PEPFAR targets recorded.</p>
          ) : (
            <div className="space-y-4">
              {Object.entries(byProject).map(([project, list]) => (
                <div key={project}>
                  <p className="text-sm font-medium text-gray-900 mb-1.5">{project} <span className="text-xs font-normal text-gray-500">{list[0]?.fiscal_year}</span></p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {KEY_INDICATORS.map((code) => {
                      const t = list.find((x) => (x.indicator_code || x.indicator?.code) === code);
                      if (!t) return null;
                      const target = Number(t.target_value || 0);
                      const achieved = Number(t.total_achievement || 0);
                      const p = pct(achieved, target);
                      return (
                        <div key={code} className="rounded-lg border p-3">
                          <p className="text-xs text-gray-500">{code.replace(/_N$/, "")}</p>
                          <p className="text-lg font-semibold tabular-nums text-gray-900">{p}%</p>
                          <p className="text-xs tabular-nums text-gray-500">{achieved.toLocaleString()} of {target.toLocaleString()}</p>
                          <div className="mt-1.5 h-1.5 rounded-full bg-gray-100">
                            <div className={`h-1.5 rounded-full ${p >= 90 ? "bg-green-600" : p >= 70 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${Math.min(p, 100)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-900">Fund requests</h2>
              <Link href="/dashboard/programs/fund-request" className="text-sm font-medium text-[#FD4A36] hover:underline">Open</Link>
            </div>
            {Object.keys(stageCounts).length === 0 ? (
              <p className="text-sm text-gray-600">No fund requests yet.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {Object.entries(stageCounts).map(([s, n]) => (
                  <li key={s} className="flex justify-between"><span className="text-gray-700">{s}</span><span className="font-medium tabular-nums">{n as number}</span></li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold text-gray-900 mb-3">Office cash at hand</h2>
            {(balances as any[]).length === 0 ? (
              <p className="text-sm text-gray-600">No office balances recorded yet. They appear once Finance records opening balances or transfers.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {(balances as any[]).slice(0, 8).map((b: any) => (
                  <li key={b.id} className="flex justify-between gap-3">
                    <span className="truncate text-gray-700">{b.location_name || b.location?.name} · {b.project_id || b.project_title || ""}</span>
                    <span className={`font-medium tabular-nums ${Number(b.current_balance) < 0 ? "text-red-600" : ""}`}>{money(Number(b.current_balance || 0), b.currency || "NGN")}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
