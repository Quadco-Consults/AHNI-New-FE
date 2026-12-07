"use client";

import { useParams, useRouter } from "next/navigation";
import { useGetSingleTravelExpenseQuery } from "@/features/admin/controllers/travelExpenseController";
import { LoadingSpinner } from "@/components/Loading";
import { DocumentToolbar } from "@/components/documents/DocumentShell";
import AhniTravelExpenseReport, { TER_COST_ROWS, TerDay, TerSigner, TerWeek } from "./AhniTravelExpenseReport";

const n = (v: unknown) => Number(v || 0) || 0;
const DAY_MS = 86400000;
/** YYYY-MM-DD -> UTC midnight (dates on the TER carry no time) */
const utc = (d: string) => {
  const [y, m, dd] = d.slice(0, 10).split("-").map(Number);
  return Date.UTC(y, m - 1, dd);
};
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
/** 4:55pm, as the sheet writes times */
const clock = (v?: string | null) => {
  if (!v) return "";
  const t = new Date(v);
  if (isNaN(t.getTime())) return "";
  const h = t.getHours();
  return `${h % 12 || 12}:${String(t.getMinutes()).padStart(2, "0")}${h < 12 ? "am" : "pm"}`;
};
const joined = (vals: (string | undefined | null)[]) => Array.from(new Set(vals.filter(Boolean) as string[])).join(" / ");

export default function TERDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();

  const { data, isLoading } = useGetSingleTravelExpenseQuery(id || "", !!id);

  if (isLoading) {
    return (
      <div className='bg-white p-8 flex justify-center items-center min-h-screen'>
        <LoadingSpinner />
      </div>
    );
  }

  if (!data?.data) {
    return (
      <div className='bg-white p-8 flex justify-center items-center min-h-screen'>
        <div className="text-red-500">Error loading travel expense report data</div>
      </div>
    );
  }

  const ter: any = data.data;
  const activities: any[] = [...(ter.activities || [])]
    .filter((a) => a.date)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.departure_datetime || "").localeCompare(String(b.departure_datetime || "")));

  // one column per day; several activities on one day are added up
  const byDate = new Map<string, any[]>();
  activities.forEach((a) => {
    const k = String(a.date).slice(0, 10);
    byDate.set(k, [...(byDate.get(k) || []), a]);
  });
  const toDay = (date: string, acts: any[]): TerDay => {
    const costs: Record<string, number> = {};
    TER_COST_ROWS.forEach((r) => {
      if (r.key) costs[r.key] = acts.reduce((t, a) => t + n(a[r.key]), 0);
    });
    return {
      date,
      departurePoint: joined(acts.map((a) => a.departure_point)),
      departureTime: joined(acts.map((a) => clock(a.departure_datetime))),
      // the ERP records no point of arrival, only the assignment location
      arrivalPoint: "",
      arrivalTime: joined(acts.map((a) => clock(a.arrival_datetime))),
      location: joined(acts.map((a) => a.assignment_location)),
      costs,
    };
  };

  // what finance allowed: shown once finance has reviewed the claim (a day adjusted or the FCOs charged)
  const financeReviewed = activities.some((a) => a.allowed_amount !== null && a.allowed_amount !== undefined) || (ter.fco_splits || []).length > 0;
  const allowedOf = (acts: any[]) =>
    acts.reduce((t, a) => t + (a.allowed_total !== undefined && a.allowed_total !== null ? n(a.allowed_total) : a.allowed_amount !== null && a.allowed_amount !== undefined ? n(a.allowed_amount) : n(a.total_amount)), 0);

  // a page for each Sunday-to-Saturday week of the trip
  const dates = Array.from(byDate.keys()).sort();
  const weeks: TerWeek[] = [];
  if (dates.length) {
    const first = utc(dates[0]);
    let start = first - new Date(first).getUTCDay() * DAY_MS;
    const end = utc(dates[dates.length - 1]);
    while (start <= end) {
      const wd = Array.from({ length: 7 }, (_, i) => iso(start + i * DAY_MS));
      const acts = wd.flatMap((d) => byDate.get(d) || []);
      weeks.push({
        dates: wd,
        days: wd.map((d) => (byDate.has(d) ? toDay(d, byDate.get(d)!) : null)),
        allowed: financeReviewed ? allowedOf(acts) : null,
      });
      start += 7 * DAY_MS;
    }
  } else {
    weeks.push({ dates: Array(7).fill(""), days: Array(7).fill(null), allowed: null });
  }

  // signatures: traveller, then the TER's own approval steps
  const who = (u: any) => u?.fullName || u?.full_name || [u?.first_name, u?.last_name].filter(Boolean).join(" ") || "";
  const LEVELS = ["REVIEW", "AUTHORIZE", "APPROVE"];
  const RANK: Record<string, number> = { PENDING: 0, REVIEWED: 1, AUTHORIZED: 2, APPROVED: 3 };
  const rank = RANK[String(ter.status)] ?? 0;
  const step = (level: string): TerSigner | undefined => {
    const a = (ter.approvals || []).find((x: any) => x.approval_level === level);
    if (!a) return undefined;
    const signed = a.is_executed === true || rank > LEVELS.indexOf(level);
    const touched = a.updated_datetime && Math.abs(new Date(a.updated_datetime).getTime() - new Date(a.created_datetime).getTime()) > 2000;
    return { name: who(a.user), done: signed, date: signed && touched ? a.updated_datetime : null };
  };
  const travellerName = who(ter.user);

  // finance box: FCOs charged, what was spent (the allowed total), advanced on the EA, and who owes whom
  const fcoLines = (ter.fco_splits || []).map((s: any) => ({
    fco: [s.fco_code, s.activity_code].filter(Boolean).join(": "),
    percentage: s.percentage !== undefined && s.percentage !== null && s.percentage !== "" ? `${Number(s.percentage)}%` : "",
  }));
  if (!fcoLines.length) {
    const f = ter.expense_authorization?.fco;
    const code = f && typeof f === "object" ? f.code || f.name : "";
    if (code) fcoLines.push({ fco: code, percentage: "" });
  }
  const expended = ter.allowed_total !== undefined && ter.allowed_total !== null ? n(ter.allowed_total) : allowedOf(activities);
  const rec = ter.reconciliation;
  const advanced = rec && rec.budgeted_total !== undefined && rec.budgeted_total !== null ? n(rec.budgeted_total) : null;
  const dueTraveller = rec ? (rec.reconciliation_type === "REIMBURSEMENT" ? n(rec.reconciliation_amount) : 0) : null;
  const dueAhni = rec ? (rec.reconciliation_type === "RETIREMENT" ? n(rec.reconciliation_amount) : 0) : null;

  return (
    <div className='bg-white p-6 print:p-0'>
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} onDownload={() => window.print()} downloadLabel='Save as PDF' />

      <AhniTravelExpenseReport
        name={travellerName}
        staffId={ter.staff_id || ter.user?.employee_id || ""}
        dateSubmitted={ter.created_datetime}
        travelFrom={dates[0] || null}
        travelTo={dates[dates.length - 1] || null}
        purpose={ter.travel_purpose || ""}
        weeks={weeks}
        traveller={{ name: travellerName, date: ter.created_datetime, done: true, doneText: "Submitted in AHNi ERP" }}
        supervisor={step("REVIEW")}
        financeReviewer={step("AUTHORIZE")}
        director={step("APPROVE")}
        fcoLines={fcoLines}
        amountExpended={expended}
        amountAdvanced={advanced}
        dueTraveller={dueTraveller}
        dueAhni={dueAhni}
      />
    </div>
  );
}
