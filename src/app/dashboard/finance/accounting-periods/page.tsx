"use client";

/**
 * Accounting periods (month-end close). Closing a month makes its books final: nothing can be
 * posted, unposted or paid with a date in it until it is reopened.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const list = (r: any) => r?.data?.data?.results || r?.data?.results || r?.data?.data || r?.data || [];
const errorOf = (e: any) => e?.response?.data?.message || e?.response?.data?.detail || "The request failed.";

export default function AccountingPeriodsPage() {
  const [periods, setPeriods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    AxiosWithToken.get("finance/accounting-periods/?page_size=200")
      .then((r) => setPeriods(list(r)))
      .catch(() => setPeriods([]))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const act = async (p: any, action: "close_period" | "reopen_period") => {
    setBusy(p.id);
    try {
      const r = await AxiosWithToken.post(`finance/accounting-periods/${p.id}/${action}/`);
      toast.success(r.data?.message || "Done");
      load();
    } catch (e) {
      toast.error(errorOf(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Accounting Periods</h1>
        <p className="text-muted-foreground">
          Month-end close. A closed month's books are final: nothing can be posted, reversed or paid with a date in it
          until it is reopened. Post or delete its draft entries before closing.
        </p>
      </div>
      <div className="rounded-lg border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="p-3">Period</th>
              <th className="p-3">Dates</th>
              <th className="p-3 text-right">Posted entries</th>
              <th className="p-3 text-right">Draft entries</th>
              <th className="p-3">Status</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td className="p-3 text-muted-foreground" colSpan={6}>Loading…</td></tr>
            )}
            {!loading && periods.length === 0 && (
              <tr><td className="p-3 text-muted-foreground" colSpan={6}>No accounting periods.</td></tr>
            )}
            {periods.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="p-3 font-medium">{p.period_name}</td>
                <td className="p-3">{p.start_date} – {p.end_date}</td>
                <td className="p-3 text-right">{p.posted_entries ?? "-"}</td>
                <td className={`p-3 text-right ${p.draft_entries ? "text-amber-700 font-medium" : ""}`}>{p.draft_entries ?? "-"}</td>
                <td className="p-3">
                  {p.is_closed ? (
                    <Badge variant="secondary">Closed{p.closed_by_name ? ` by ${p.closed_by_name}` : ""}</Badge>
                  ) : (
                    <Badge variant="outline">Open</Badge>
                  )}
                </td>
                <td className="p-3 text-right">
                  {p.is_closed ? (
                    <Button size="sm" variant="outline" disabled={busy === p.id} onClick={() => act(p, "reopen_period")}>Reopen</Button>
                  ) : (
                    <Button size="sm" disabled={busy === p.id} onClick={() => act(p, "close_period")}>Close month</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
