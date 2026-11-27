"use client";

/**
 * The chosen activity's cost sheet in an activity memo: each line (units x days x frequency x rate)
 * with what earlier memos have requested and what remains. "Use cost sheet" fills the expenses from
 * it; lines asking for more than remains are flagged.
 */
import { useEffect, useState } from "react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";

export type CostSheetLine = {
  id: string;
  description: string;
  units: string;
  days: string;
  frequency: string;
  rate_ngn: string;
  total_cost_ngn: string;
  requested_ngn: string;
  remaining_ngn: string;
};

const money = (v: any) => `₦${(Number(v) || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;

export default function CostSheetPanel({
  activityId,
  memoId,
  expenses,
  onUse,
  onLoaded,
}: {
  activityId?: string | null;
  memoId?: string | null;
  expenses: any[];
  onUse: (lines: CostSheetLine[]) => void;
  onLoaded?: (lines: CostSheetLine[]) => void;
}) {
  const [data, setData] = useState<{ source: string; lines: CostSheetLine[]; remaining_ngn: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activityId) {
      setData(null);
      onLoaded?.([]);
      return;
    }
    setLoading(true);
    const q = memoId ? `?exclude_memo=${memoId}` : "";
    AxiosWithToken.get(`programs/plans/activity/${activityId}/cost-sheet/${q}`)
      .then((r) => {
        const d = r.data?.data ?? r.data;
        setData(d);
        onLoaded?.(d?.lines || []);
      })
      .catch(() => {
        setData(null);
        onLoaded?.([]);
      })
      .finally(() => setLoading(false));
  }, [activityId, memoId]);

  if (!activityId) return null;
  if (loading) return <p className="text-sm text-muted-foreground">Loading the activity's cost sheet…</p>;
  if (!data || !data.lines?.length)
    return (
      <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
        This activity has no cost sheet. Add its cost lines in the work plan (or on the unplanned activity) so memos can draw on them.
      </p>
    );

  // what this memo asks for, per cost sheet line
  const askedFor: Record<string, number> = {};
  for (const e of expenses || []) {
    if (e?.cost_sheet_line) askedFor[e.cost_sheet_line] = (askedFor[e.cost_sheet_line] || 0) + (Number(e.total_cost) || 0);
  }

  return (
    <div className="space-y-2 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="font-semibold">Activity cost sheet</h4>
          <p className="text-xs text-muted-foreground">
            {data.source === "unplanned" ? "Unplanned activity" : "From the work plan"} · remaining {money(data.remaining_ngn)}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => onUse(data.lines)}>
          Use cost sheet
        </Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b text-left">
              <th className="py-1 pr-2">Item</th>
              <th className="py-1 pr-2 text-right">Budget</th>
              <th className="py-1 pr-2 text-right">Requested before</th>
              <th className="py-1 pr-2 text-right">Remaining</th>
              <th className="py-1 text-right">This memo</th>
            </tr>
          </thead>
          <tbody>
            {data.lines.map((l) => {
              const asked = askedFor[l.id] || 0;
              const over = asked > Number(l.remaining_ngn);
              return (
                <tr key={l.id} className="border-b">
                  <td className="py-1 pr-2">{l.description}</td>
                  <td className="py-1 pr-2 text-right font-mono">{money(l.total_cost_ngn)}</td>
                  <td className="py-1 pr-2 text-right font-mono">{money(l.requested_ngn)}</td>
                  <td className="py-1 pr-2 text-right font-mono">{money(l.remaining_ngn)}</td>
                  <td className={`py-1 text-right font-mono ${over ? "font-semibold text-red-600" : ""}`}>
                    {asked ? money(asked) : "-"}
                    {over && " (over)"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {data.lines.some((l) => (askedFor[l.id] || 0) > Number(l.remaining_ngn)) && (
        <p className="text-xs text-red-600">
          Some lines ask for more than remains on the cost sheet. Reduce them, or explain why in the memo's justification.
        </p>
      )}
    </div>
  );
}
