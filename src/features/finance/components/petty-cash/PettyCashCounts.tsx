"use client";

/**
 * Petty cash counts (manual md 579, 613): a month-end count and surprise counts of the float. The
 * cash counted is compared with the book balance at the time, and someone other than the counter
 * verifies the count.
 */
import { useState } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusPill } from "@/components/ui/status-pill";
import GuardedButton from "@/features/finance/components/common/GuardedButton";
import { apiMessage, getMe, listRows, naira, okMessage, sameId, shortDate } from "@/features/finance/utils/financeApi";
import { localISODate } from "@/utils/localDate";

const KIND_LABEL: Record<string, string> = { month_end: "Month-end", surprise: "Surprise" };

export default function PettyCashCounts({ floatKey }: { floatKey?: string }) {
  const me = getMe();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ counted_amount: "", kind: "month_end", count_date: localISODate(), notes: "" });
  const { data: counts = [], refetch, isLoading } = useQuery<any[]>({
    queryKey: ["petty-cash-counts", floatKey],
    queryFn: async () => listRows((await AxiosWithToken.get("finance/petty-cash/float/counts/", { params: { float: floatKey || undefined } })).data),
    refetchOnWindowFocus: false,
  });

  const record = async () => {
    setBusy(true);
    try {
      const r = await AxiosWithToken.post("finance/petty-cash/float/counts/", {
        counted_amount: form.counted_amount,
        kind: form.kind,
        count_date: form.count_date || undefined,
        notes: form.notes || undefined,
        float: floatKey || undefined,
      });
      toast.success(okMessage(r.data, "Count recorded"));
      setOpen(false);
      setForm({ counted_amount: "", kind: "month_end", count_date: localISODate(), notes: "" });
      refetch();
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (id: string) => {
    setBusy(true);
    try {
      const r = await AxiosWithToken.post(`finance/petty-cash/float/counts/${id}/verify/`, {});
      toast.success(okMessage(r.data, "Count verified"));
      refetch();
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-base">Cash counts</CardTitle>
          <p className="text-xs text-muted-foreground">
            Count the float at month end and by surprise. Someone other than the counter verifies each count.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setOpen(!open)}>Record a count</Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {open && (
          <div className="grid gap-3 rounded-md bg-muted/40 p-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label>Cash counted (₦) *</Label>
              <Input type="number" min="0" step="0.01" value={form.counted_amount} onChange={(e) => setForm({ ...form, counted_amount: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Kind of count</Label>
              <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="month_end">Month-end</SelectItem>
                  <SelectItem value="surprise">Surprise</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Count date</Label>
              <Input type="date" max={localISODate()} value={form.count_date} onChange={(e) => setForm({ ...form, count_date: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Who was present, differences explained" />
            </div>
            <div className="sm:col-span-4 flex gap-2">
              <Button size="sm" disabled={busy || form.counted_amount === "" || Number(form.counted_amount) < 0} onClick={record}>Save count</Button>
              <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <span className="text-xs text-muted-foreground self-center">The book balance is taken from the ledger when you save.</span>
            </div>
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Kind</TableHead>
              <TableHead className="text-right">Counted</TableHead>
              <TableHead className="text-right">Book balance</TableHead>
              <TableHead className="text-right">Difference</TableHead>
              <TableHead>Counted by</TableHead>
              <TableHead>Verified</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {counts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  {isLoading ? "Loading counts..." : "No counts recorded yet"}
                </TableCell>
              </TableRow>
            ) : counts.map((c: any) => {
              const diff = Number(c.difference || 0);
              const mine = c.counted_by_id ? sameId(c.counted_by_id, me.id) : !!me.name && c.counted_by === me.name;
              return (
                <TableRow key={c.id}>
                  <TableCell>{shortDate(c.count_date)}</TableCell>
                  <TableCell>{KIND_LABEL[c.kind] || c.kind}</TableCell>
                  <TableCell className="text-right font-mono">{naira(c.counted_amount)}</TableCell>
                  <TableCell className="text-right font-mono">{naira(c.book_balance)}</TableCell>
                  <TableCell className={`text-right font-mono ${diff === 0 ? "text-green-700" : "text-red-700"}`}>
                    {diff === 0 ? "Agrees" : naira(diff)}
                  </TableCell>
                  <TableCell>{c.counted_by}</TableCell>
                  <TableCell>
                    {c.verified_by ? (
                      <span className="text-xs"><StatusPill label="Verified" tone="green" /> {c.verified_by}</span>
                    ) : (
                      <GuardedButton size="sm" variant="outline" disabled={busy} onClick={() => verify(c.id)}
                        blockedReason={mine ? "You did this count, so someone else must verify it." : null}>
                        Verify
                      </GuardedButton>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
