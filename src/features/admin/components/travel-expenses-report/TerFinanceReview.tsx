"use client";

/**
 * Finance review of a travel expense report, as on the TER template:
 * - "Costs Claimed / Costs Allowed": allow each day in full (leave empty) or adjust it, with a reason.
 * - "FCO No | % per FCO | Amount": charge the allowed total across FCOs (percentages total 100%).
 * The travel reconciliation (due to traveller / due to AHNi) uses the allowed total.
 */
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Line = { id: string; date: string; claimed: number; allowed: string; note: string };
type Split = { fco: string; activity_code: string; percentage: string };

const money = (n: number) => `₦${(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function TerFinanceReview({ ter, onSaved }: { ter: any; onSaved?: () => void }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [splits, setSplits] = useState<Split[]>([]);
  const [fcos, setFcos] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLines(
      (ter?.activities || []).map((a: any) => ({
        id: String(a.id),
        date: a.date,
        claimed: Number(a.total_amount || 0),
        allowed: a.allowed_amount === null || a.allowed_amount === undefined ? "" : String(a.allowed_amount),
        note: a.allowed_note || "",
      }))
    );
    const existing = (ter?.fco_splits || []).map((s: any) => ({
      fco: String(s.fco), activity_code: s.activity_code || "", percentage: String(Number(s.percentage)),
    }));
    setSplits(existing.length ? existing : ter?.fco ? [{ fco: String(ter.fco?.id ?? ter.fco), activity_code: "", percentage: "100" }] : []);
  }, [ter]);

  useEffect(() => {
    AxiosWithToken.get("finance/fco-numbers/?size=1000")
      .then((r) => setFcos(r.data?.data?.results || r.data?.results || []))
      .catch(() => setFcos([]));
  }, []);

  const claimedTotal = useMemo(() => lines.reduce((t, l) => t + l.claimed, 0), [lines]);
  const allowedTotal = useMemo(
    () => lines.reduce((t, l) => t + (l.allowed === "" ? l.claimed : Number(l.allowed) || 0), 0),
    [lines]
  );
  const pctTotal = splits.reduce((t, s) => t + (Number(s.percentage) || 0), 0);

  const setLine = (i: number, k: keyof Line, v: string) =>
    setLines((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  const setSplit = (i: number, k: keyof Split, v: string) =>
    setSplits((ss) => ss.map((s, j) => (j === i ? { ...s, [k]: v } : s)));

  const save = async () => {
    for (const l of lines) {
      if (l.allowed !== "" && (Number(l.allowed) < 0 || Number(l.allowed) > l.claimed)) {
        toast.error(`Allowed amount for ${l.date} must be between 0 and the claimed ${money(l.claimed)}.`);
        return;
      }
      if (l.allowed !== "" && Number(l.allowed) < l.claimed && !l.note.trim()) {
        toast.error(`Give a reason for the adjustment on ${l.date}.`);
        return;
      }
    }
    if (splits.length && Math.abs(pctTotal - 100) > 0.001) {
      toast.error(`The FCO percentages add up to ${pctTotal}%, not 100%.`);
      return;
    }
    if (splits.some((s) => !s.fco)) {
      toast.error("Choose an FCO for every split.");
      return;
    }
    setSaving(true);
    try {
      await AxiosWithToken.post(`admins/reports/travel-expenses/${ter.id}/finance-review/`, {
        lines: lines.map((l) => ({ id: l.id, allowed_amount: l.allowed === "" ? null : l.allowed, allowed_note: l.note })),
        fco_splits: splits,
      });
      toast.success("Finance review saved.");
      onSaved?.();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "The finance review could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div>
        <h3 className="text-lg font-bold">Finance review</h3>
        <p className="text-sm text-muted-foreground">
          Leave "Allowed" empty to allow a day in full. The reconciliation uses the allowed total.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2 pr-2">Date</th>
              <th className="py-2 pr-2 text-right">Claimed</th>
              <th className="py-2 pr-2">Allowed</th>
              <th className="py-2">Reason for adjustment</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={l.id} className="border-b">
                <td className="py-2 pr-2">{l.date}</td>
                <td className="py-2 pr-2 text-right font-mono">{money(l.claimed)}</td>
                <td className="py-2 pr-2">
                  <Input
                    inputMode="decimal"
                    className="h-8 w-36 font-mono"
                    placeholder="as claimed"
                    value={l.allowed}
                    onChange={(e) => setLine(i, "allowed", e.target.value.replace(/[^\d.]/g, ""))}
                  />
                </td>
                <td className="py-2">
                  <Input className="h-8" value={l.note} onChange={(e) => setLine(i, "note", e.target.value)} />
                </td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="py-2 pr-2">Total</td>
              <td className="py-2 pr-2 text-right font-mono">{money(claimedTotal)}</td>
              <td className="py-2 pr-2 font-mono">{money(allowedTotal)}</td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">Charge to FCOs</h4>
          <Button type="button" variant="outline" size="sm"
                  onClick={() => setSplits((s) => [...s, { fco: "", activity_code: "", percentage: "" }])}>
            <Plus className="mr-1 h-4 w-4" /> Add FCO
          </Button>
        </div>
        {splits.map((s, i) => (
          <div key={i} className="grid grid-cols-12 items-center gap-2">
            <select
              className="col-span-5 h-9 rounded-md border px-2 text-sm"
              value={s.fco}
              onChange={(e) => setSplit(i, "fco", e.target.value)}
            >
              <option value="">Choose FCO</option>
              {fcos.map((f: any) => (
                <option key={f.id} value={String(f.id)}>{f.display || f.code || f.name}</option>
              ))}
            </select>
            <Input className="col-span-3 h-9" placeholder="Activity / BL code"
                   value={s.activity_code} onChange={(e) => setSplit(i, "activity_code", e.target.value)} />
            <Input className="col-span-2 h-9" inputMode="decimal" placeholder="%"
                   value={s.percentage} onChange={(e) => setSplit(i, "percentage", e.target.value.replace(/[^\d.]/g, ""))} />
            <span className="col-span-1 text-right font-mono text-xs">
              {money((allowedTotal * (Number(s.percentage) || 0)) / 100)}
            </span>
            <Button type="button" variant="ghost" size="icon" className="col-span-1"
                    aria-label="Remove FCO" onClick={() => setSplits((ss) => ss.filter((_, j) => j !== i))}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        {splits.length > 0 && (
          <p className={`text-xs ${Math.abs(pctTotal - 100) > 0.001 ? "text-red-600" : "text-muted-foreground"}`}>
            Total {pctTotal}% (must be 100%)
          </p>
        )}
      </div>

      <div className="flex justify-end">
        <Button type="button" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save finance review"}</Button>
      </div>
    </div>
  );
}
