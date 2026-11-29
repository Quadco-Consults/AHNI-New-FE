"use client";

/**
 * The petty cash (imprest) float: what the custodian holds, and topping it up from a naira bank
 * account (Dr Petty Cash float / Cr bank). Petty cash is paid from this float; nothing used to fund
 * it, so it could only go negative.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { localISODate } from "@/utils/localDate";

const naira = (v: any) => `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PettyCashFloatCard({ onChange }: { onChange?: () => void }) {
  const [info, setInfo] = useState<any>(null);
  const [banks, setBanks] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ bank_account_id: "", amount: "", date: localISODate(), reference: "" });

  const load = () =>
    AxiosWithToken.get("finance/petty-cash/float/").then((r: any) => setInfo(r?.data?.data)).catch(() => setInfo(null));
  useEffect(() => {
    load();
    AxiosWithToken.get("finance/bank-accounts/?page_size=500")
      .then((r: any) => {
        const rows = r?.data?.data?.results || r?.data?.results || r?.data?.data || r?.data || [];
        setBanks((Array.isArray(rows) ? rows : []).filter((b: any) => (b.currency || "NGN") === "NGN"));
      })
      .catch(() => setBanks([]));
  }, []);

  const topUp = async () => {
    setBusy(true);
    try {
      const r = await AxiosWithToken.post("finance/petty-cash/float/", { ...form, reference: form.reference || undefined });
      toast.success(r.data?.message || "Float topped up");
      setOpen(false);
      setForm({ ...form, amount: "", reference: "" });
      load();
      onChange?.();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Top-up failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm text-muted-foreground">Petty cash float {info?.account ? `(${info.account})` : ""}</p>
          <p className={`text-2xl font-bold ${Number(info?.balance) < 0 ? "text-red-600" : ""}`}>{naira(info?.balance)}</p>
          {info?.top_ups?.[0] && (
            <p className="text-xs text-muted-foreground">
              Last top-up {info.top_ups[0].date}: {naira(info.top_ups[0].amount)} ({info.top_ups[0].entry_number})
            </p>
          )}
        </div>
        <Button size="sm" variant="outline" onClick={() => setOpen(!open)}>Top up float</Button>
      </div>
      {open && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[16rem]">
            <label className="text-xs text-muted-foreground">From bank account</label>
            <select className="w-full rounded-md border px-3 py-2 text-sm" value={form.bank_account_id}
              onChange={(e) => setForm({ ...form, bank_account_id: e.target.value })}>
              <option value="">Choose…</option>
              {banks.map((b: any) => (
                <option key={b.id} value={b.id}>{b.account_name} ({b.account_number})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Amount (₦)</label>
            <Input type="number" min="0" step="0.01" className="h-9 w-36" value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Date</label>
            <Input type="date" max={localISODate()} className="h-9 w-40" value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Cheque / reference</label>
            <Input className="h-9 w-40" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          </div>
          <Button size="sm" disabled={busy || !form.bank_account_id || !(Number(form.amount) > 0)} onClick={topUp}>
            Post top-up
          </Button>
        </div>
      )}
    </div>
  );
}
