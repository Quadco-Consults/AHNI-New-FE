"use client";

/**
 * Procurement report, from AHNi's records (GET procurements/report/).
 *
 * The page used to show fixed sample figures (N50M spent, 98% on time, "Group A" to "Group E") that
 * were not from the system. Every figure here is counted from purchase requests, solicitations, CBAs,
 * purchase orders and goods received notes, for the period and office chosen.
 */
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import BreadcrumbCard from "@/components/Breadcrumb";
import { LoadingSpinner } from "@/components/Loading";
import { Input } from "@/components/ui/input";

type Row = { name: string; value: number };
type ReportData = {
  period: { from: string; to: string; location: string | null };
  summary: {
    total_awarded: number;
    orders: number;
    suppliers_used: number;
    savings: number;
    savings_rate: number | null;
    average_cycle_days: number | null;
    on_time_deliveries: number;
    late_deliveries: number;
    on_time_rate: number | null;
    approved_suppliers: number;
    registrations_pending: number;
  };
  in_progress: Record<string, number>;
  by_month: { month: string; value: number }[];
  by_project: Row[];
  by_office: Row[];
  by_category: Row[];
  by_method: Row[];
  top_suppliers: Row[];
};

// one series: a single hue (validated against the light and dark surfaces)
const SERIES = "#257de0";

const naira = (n: number) => `₦${(n || 0).toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;
const compact = (n: number) =>
  n >= 1_000_000 ? `₦${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `₦${Math.round(n / 1_000)}k` : naira(n);

const isoDaysAgo = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

const IN_PROGRESS_LABELS: Record<string, string> = {
  requests_awaiting_officer: "Approved requests waiting for an officer",
  requests_in_procurement: "Requests being bought (no order yet)",
  solicitations_open: "RFQs and RFPs open for bids",
  cbas_awaiting_approval: "Bid analyses not yet approved",
  orders_awaiting_approval: "Purchase orders awaiting approval",
  deliveries_awaiting_acceptance: "Deliveries awaiting inspection",
};

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl border bg-white p-4 dark:bg-[hsl(15,13%,6%)]">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-gray-900 dark:text-gray-100">{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </div>
  );
}

/** A ranked list with a thin bar per row: the value is always written, so the bar never carries it alone. */
function Ranked({ title, rows, empty }: { title: string; rows: Row[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="rounded-xl border bg-white p-4 dark:bg-[hsl(15,13%,6%)]">
      <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">{empty}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.name} title={`${r.name}: ${naira(r.value)}`}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate text-gray-700 dark:text-gray-300">{r.name}</span>
                <span className="shrink-0 tabular-nums text-gray-900 dark:text-gray-100">{naira(r.value)}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800">
                <div className="h-2 rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: SERIES }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const Report = () => {
  const [from, setFrom] = useState(isoDaysAgo(364));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState("");

  const { data: locations = [] } = useQuery({
    queryKey: ["report-locations"],
    queryFn: async () => {
      const r: any = (await AxiosWithToken.get("config/locations/", { params: { page: 1, size: 1000 } })).data;
      const list = r?.data?.results ?? r?.results ?? r?.data ?? r ?? [];
      return (Array.isArray(list) ? list : []) as { id: string; name: string }[];
    },
    staleTime: 10 * 60_000,
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["procurement-report", from, to, location],
    queryFn: async () =>
      ((await AxiosWithToken.get("procurements/report/", { params: { from, to, location: location || undefined } })).data as any)
        ?.data as ReportData,
  });

  const s = data?.summary;
  const anyMonth = useMemo(() => (data?.by_month || []).some((m) => m.value > 0), [data]);

  return (
    <section className="space-y-6">
      <BreadcrumbCard list={[{ name: "Procurement", icon: true }, { name: "Procurement Report", icon: false }]} />

      {/* filters: one row above everything they control */}
      <div className="flex flex-wrap items-end gap-4 rounded-xl border bg-white p-4 dark:bg-[hsl(15,13%,6%)]">
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">From</span>
          <Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">To</span>
          <Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Office</span>
          <select
            className="h-10 rounded-md border bg-transparent px-3 text-sm"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          >
            <option value="">All offices</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <p className="ml-auto max-w-md text-xs text-gray-500">
          Awards are approved purchase orders, at their gross value. Savings compare each order with its purchase
          request&apos;s estimate. On time compares accepted deliveries with the order&apos;s delivery date.
        </p>
      </div>

      {isLoading && <LoadingSpinner />}
      {error && <p className="text-sm text-red-600">The report could not be loaded. Try again.</p>}

      {s && data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tile label="Value awarded" value={naira(s.total_awarded)} note={`${s.orders} purchase order(s), ${s.suppliers_used} supplier(s)`} />
            <Tile
              label="Savings against estimates"
              value={naira(s.savings)}
              note={s.savings_rate === null ? "No order with an estimate yet" : `${s.savings_rate.toFixed(1)}% below the requests' estimates`}
            />
            <Tile
              label="Average time to award"
              value={s.average_cycle_days === null ? "-" : `${s.average_cycle_days} days`}
              note="From the request's approval to the order's approval"
            />
            <Tile
              label="Delivered on time"
              value={s.on_time_rate === null ? "-" : `${s.on_time_rate}%`}
              note={`${s.on_time_deliveries} on time, ${s.late_deliveries} late`}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-xl border bg-white p-4 lg:col-span-2 dark:bg-[hsl(15,13%,6%)]">
              <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-gray-100">Value awarded by month</h3>
              {anyMonth ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.by_month} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
                      <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} interval="preserveStartEnd" />
                      <YAxis tickFormatter={compact} tickLine={false} axisLine={false} fontSize={11} width={64} />
                      <Tooltip
                        cursor={{ fill: "currentColor", fillOpacity: 0.05 }}
                        formatter={(v: any) => [naira(Number(v)), "Awarded"] as any}
                      />
                      <Bar dataKey="value" fill={SERIES} maxBarSize={24} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-gray-500">Nothing was awarded in this period.</p>
              )}
            </div>
            <div className="rounded-xl border bg-white p-4 dark:bg-[hsl(15,13%,6%)]">
              <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-gray-100">In progress now</h3>
              <ul className="space-y-2 text-sm">
                {Object.entries(data.in_progress).map(([k, v]) => (
                  <li key={k} className="flex justify-between gap-3">
                    <span className="text-gray-600 dark:text-gray-400">{IN_PROGRESS_LABELS[k] || k}</span>
                    <span className="font-semibold tabular-nums">{v}</span>
                  </li>
                ))}
                <li className="flex justify-between gap-3 border-t pt-2">
                  <span className="text-gray-600 dark:text-gray-400">Approved suppliers</span>
                  <span className="font-semibold tabular-nums">{s.approved_suppliers}</span>
                </li>
                <li className="flex justify-between gap-3">
                  <span className="text-gray-600 dark:text-gray-400">Supplier registrations to review</span>
                  <span className="font-semibold tabular-nums">{s.registrations_pending}</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Ranked title="By project" rows={data.by_project} empty="No awards in this period." />
            <Ranked title="By office" rows={data.by_office} empty="No awards in this period." />
            <Ranked title="By category" rows={data.by_category} empty="No awards in this period." />
            <Ranked title="By procurement method" rows={data.by_method} empty="No awards in this period." />
            <Ranked title="Top suppliers" rows={data.top_suppliers} empty="No awards in this period." />
          </div>
        </>
      )}
    </section>
  );
};

export default Report;
