"use client";

/**
 * The petty cash (imprest) float: what the custodian holds against its ceiling (N200,000 at Head
 * Office, manual md 611), and topping it up from a naira bank account. A top-up is a request: the
 * Director of Finance approves it (which posts Dr Petty Cash float / Cr bank) or rejects it, and
 * never the person who asked for it.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusPill } from "@/components/ui/status-pill";
import { confirmDialog } from "@/components/ConfirmDialogHost";
import { localISODate } from "@/utils/localDate";
import { useApprovalPeople } from "@/features/auth/controllers/useApprovalPeople";
import GuardedButton from "@/features/finance/components/common/GuardedButton";
import { apiMessage, getMe, naira, okMessage, sameId, shortDate, PETTY_CASH_FLOAT_CEILING } from "@/features/finance/utils/financeApi";

export default function PettyCashFloatCard({ onChange, floatKey, onFloatChange }: { onChange?: () => void; floatKey?: string; onFloatChange?: (key: string) => void }) {
  const me = getMe();
  const { authorizers } = useApprovalPeople();
  const [info, setInfo] = useState<any>(null);
  const [banks, setBanks] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ bank_account_id: "", amount: "", date: localISODate(), reference: "" });
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const load = () =>
    AxiosWithToken.get("finance/petty-cash/float/", { params: { float: floatKey || undefined } })
      .then((r: any) => setInfo(r?.data?.data)).catch(() => setInfo(null));
  // each office has its own float (state offices: N100,000 ceiling); HQ Finance can switch between them
  useEffect(() => { load(); }, [floatKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    AxiosWithToken.get("finance/bank-accounts/?page_size=500&size=500")
      .then((r: any) => {
        const rows = r?.data?.data?.results || r?.data?.results || r?.data?.data || r?.data || [];
        setBanks((Array.isArray(rows) ? rows : []).filter((b: any) => (b.currency || "NGN") === "NGN"));
      })
      .catch(() => setBanks([]));
  }, []);

  const balance = Number(info?.balance || 0);
  const ceiling = Number(info?.ceiling || PETTY_CASH_FLOAT_CEILING);
  const replenishAt = Number(info?.replenish_level || 0);
  const pending: any[] = info?.pending_top_ups || [];
  const pendingTotal = pending.reduce((t, p) => t + Number(p.amount || 0), 0);
  const room = Math.max(ceiling - balance - pendingTotal, 0);
  const canDecide = me.isAdmin || authorizers.some((u: any) => sameId(u.id, me.id));
  const pct = ceiling > 0 ? Math.min(Math.max(balance / ceiling, 0), 1) * 100 : 0;

  const topUp = async () => {
    if (Number(form.amount) > room) {
      return toast.error(`The float can take at most ${naira(room)} more (ceiling ${naira(ceiling)}, including top-ups awaiting approval).`);
    }
    setBusy(true);
    try {
      const r = await AxiosWithToken.post("finance/petty-cash/float/", { ...form, reference: form.reference || undefined, float: info?.float });
      toast.success(okMessage(r.data, "Top-up requested"));
      setOpen(false);
      setForm({ ...form, amount: "", reference: "" });
      load();
      onChange?.();
    } catch (e: any) {
      toast.error(apiMessage(e, "Top-up failed"));
    } finally {
      setBusy(false);
    }
  };

  const decide = async (t: any, decision: "approve" | "reject") => {
    if (decision === "approve") {
      const ok = await confirmDialog({
        title: `Approve the ${naira(t.amount)} top-up?`,
        description: `This posts the transfer from ${t.bank_account_name} to the petty cash float. It cannot be undone here.`,
        confirmText: "Approve and post",
      });
      if (!ok) return;
    }
    setBusy(true);
    try {
      const r = await AxiosWithToken.post(`finance/petty-cash/float/top-ups/${t.id}/${decision}/`,
        decision === "reject" ? { reason: rejectReason.trim() } : {});
      toast.success(okMessage(r.data, decision === "approve" ? "Top-up approved" : "Top-up rejected"));
      setRejecting(null);
      setRejectReason("");
      load();
      onChange?.();
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const decideBlocked = (t: any) =>
    sameId(t.requested_by_id, me.id) ? "You requested this top-up, so someone else must decide it (segregation of duties)."
      : !canDecide ? "Only the Director of Finance (authorise permission) can decide a top-up."
      : null;

  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-[16rem] flex-1">
          {(info?.floats?.length ?? 0) > 1 ? (
            <select name="petty_float" className="mb-1 rounded-md border px-2 py-1 text-sm" value={info?.float ?? ""}
                    onChange={(e) => onFloatChange?.(e.target.value)}>
              {info.floats.map((f: any) => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select>
          ) : (
            <p className="text-sm text-muted-foreground">{info?.label || `Petty cash float ${info?.account ? `(${info.account})` : ""}`}</p>
          )}
          <p className={`text-2xl font-bold ${balance < 0 ? "text-red-600" : ""}`}>
            {naira(balance)} <span className="text-sm font-normal text-muted-foreground">of {naira(ceiling)} ceiling</span>
          </p>
          <div className="mt-2 h-2 w-full max-w-md overflow-hidden rounded-full bg-muted">
            <div className={`h-full ${replenishAt && balance < replenishAt ? "bg-amber-500" : "bg-green-600"}`} style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {replenishAt ? `Replenish before it falls below ${naira(replenishAt)}. ` : ""}
            {pendingTotal > 0 ? `${naira(pendingTotal)} awaiting approval. ` : ""}
            Room for {naira(room)} more.
          </p>
          {replenishAt > 0 && balance < replenishAt && (
            <p className="mt-1 text-xs font-medium text-amber-800">The float is below its replenish level. Request a top-up.</p>
          )}
          {info?.top_ups?.[0] && (
            <p className="text-xs text-muted-foreground">
              Last top-up {shortDate(info.top_ups[0].date)}: {naira(info.top_ups[0].amount)} ({info.top_ups[0].entry_number})
            </p>
          )}
        </div>
        <GuardedButton size="sm" variant="outline" onClick={() => setOpen(!open)}
          blockedReason={room <= 0 ? `The float is at its ${naira(ceiling)} ceiling (including top-ups awaiting approval).` : null}>
          Request top-up
        </GuardedButton>
      </div>

      {open && (
        <div className="flex flex-wrap items-end gap-2 rounded-md bg-muted/40 p-3">
          <div className="min-w-[16rem]">
            <label className="text-xs text-muted-foreground">From bank account</label>
            <select className="w-full rounded-md border px-3 py-2 text-sm" value={form.bank_account_id}
              onChange={(e) => setForm({ ...form, bank_account_id: e.target.value })}>
              <option value="">Choose...</option>
              {banks.map((b: any) => (
                <option key={b.id} value={b.id}>{b.account_name} ({b.account_number})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Amount (₦, at most {naira(room)})</label>
            <Input type="number" min="0" max={room} step="0.01" className="h-9 w-40" value={form.amount}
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
            Request top-up
          </Button>
          <p className="w-full text-xs text-muted-foreground">
            The Director of Finance approves the top-up before the money moves from the bank to the float.
          </p>
        </div>
      )}

      {pending.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Top-ups awaiting approval</p>
          {pending.map((t: any) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill label="Pending" tone="amber" />
                <span className="font-medium">{naira(t.amount)}</span>
                <span className="text-muted-foreground">
                  from {t.bank_account_name}, {shortDate(t.date)}{t.reference ? `, ref ${t.reference}` : ""}, requested by {t.requested_by}
                </span>
              </div>
              {rejecting === t.id ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Input className="h-8 w-56" placeholder="Reason for rejecting" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
                  <Button size="sm" variant="destructive" disabled={busy || !rejectReason.trim()} onClick={() => decide(t, "reject")}>Reject</Button>
                  <Button size="sm" variant="ghost" onClick={() => setRejecting(null)}>Keep</Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <GuardedButton size="sm" disabled={busy} blockedReason={decideBlocked(t)} onClick={() => decide(t, "approve")}>Approve</GuardedButton>
                  <GuardedButton size="sm" variant="outline" disabled={busy} blockedReason={decideBlocked(t)} onClick={() => setRejecting(t.id)}>Reject</GuardedButton>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
