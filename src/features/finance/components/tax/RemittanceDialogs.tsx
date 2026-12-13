"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useApiGet } from "@/lib/apiResource";

// Tax remittance: prepare one per tax type + authority + project + period from the tax withheld, then raise
// the payment voucher that pays it (normal review / authorise / approve; the remittance is paid, and its
// withholdings remitted, when that voucher is paid). The page's buttons had no actions behind them.
const errorText = (e: any, fallback: string) => {
  const d = e?.response?.data;
  if (typeof d?.message === "string" && d.status === "error") return d.message;
  const err = d?.errors || d?.data || d;
  if (err && typeof err === "object") {
    const first = Object.entries(err).filter(([k]) => !["status", "message"].includes(k))
      .map(([k, v]) => `${k === "non_field_errors" ? "" : k + ": "}${Array.isArray(v) ? v.join(" ") : v}`)[0];
    if (first) return first;
  }
  return d?.message || d?.detail || fallback;
};
const list = (d: any) => d?.results ?? d?.data?.results ?? (Array.isArray(d) ? d : []);
const sel = "w-full rounded-md border px-3 py-2 text-sm";

export function PrepareRemittanceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient();
  const authorities = list(useApiGet<any>("finance/tax-authorities/", { size: 100 }, open).data);
  const types = list(useApiGet<any>("finance/tax-types/", { size: 100 }, open).data);
  const projects = list(useApiGet<any>("projects/", { size: 200 }, open).data);
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState({ tax_authority_id: "", tax_type_id: "", project_id: "", period_from: today.slice(0, 8) + "01", period_to: today });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open && !f.tax_authority_id && authorities.length) setF((x) => ({ ...x, tax_authority_id: authorities[0].id }));
  }, [open, authorities.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (!f.tax_authority_id || !f.tax_type_id) return toast.error("Choose the tax authority and the tax type.");
    setSaving(true);
    try {
      const res = await AxiosWithToken.post("finance/tax-remittances/prepare/", { ...f, project_id: f.project_id || null });
      toast.success(res.data?.data?.message || res.data?.message || "Remittance prepared.");
      qc.invalidateQueries();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(errorText(e, "Could not prepare the remittance."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Prepare a tax remittance</DialogTitle></DialogHeader>
        <p className="text-sm text-gray-600">
          Gathers the tax withheld (still pending) for one tax type, authority and project in the period.
        </p>
        <div className="space-y-3">
          <div><label className="text-sm font-medium">Tax authority *</label>
            <select name="tax_authority_id" className={sel} value={f.tax_authority_id} onChange={(e) => setF({ ...f, tax_authority_id: e.target.value })}>
              <option value="">Choose…</option>
              {authorities.map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select></div>
          <div><label className="text-sm font-medium">Tax type *</label>
            <select name="tax_type_id" className={sel} value={f.tax_type_id} onChange={(e) => setF({ ...f, tax_type_id: e.target.value })}>
              <option value="">Choose…</option>
              {types.map((t: any) => <option key={t.id} value={t.id}>{t.name} ({Number(t.rate)}%)</option>)}
            </select></div>
          <div><label className="text-sm font-medium">Project</label>
            <select name="project_id" className={sel} value={f.project_id} onChange={(e) => setF({ ...f, project_id: e.target.value })}>
              <option value="">All projects</option>
              {projects.map((p: any) => <option key={p.id} value={p.id}>{p.project_id} - {p.title}</option>)}
            </select>
            <p className="mt-1 text-xs text-gray-500">Tax is paid from each project&apos;s own account, so prepare one per project.</p></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-sm font-medium">From</label>
              <Input name="period_from" type="date" value={f.period_from} onChange={(e) => setF({ ...f, period_from: e.target.value })} /></div>
            <div><label className="text-sm font-medium">To</label>
              <Input name="period_to" type="date" value={f.period_to} onChange={(e) => setF({ ...f, period_to: e.target.value })} /></div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Preparing..." : "Prepare"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RaiseRemittanceVoucherDialog({ remittance, onOpenChange }: { remittance: any | null; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient();
  const open = !!remittance;
  const banks = list(useApiGet<any>("finance/bank-accounts/", { size: 300 }, open).data)
    .filter((b: any) => b.is_active !== false && (b.currency || "NGN") === "NGN" && b.account_type !== "other"
      && (!remittance?.project || b.project === remittance.project));
  const [bank, setBank] = useState("");
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) setBank(banks.find((b: any) => b.is_default)?.id ?? ""); }, [open, banks.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (!bank) return toast.error("Choose the bank account to pay from.");
    setSaving(true);
    try {
      const res = await AxiosWithToken.post(`finance/tax-remittances/${remittance.id}/update-status/`,
        { status: "PAID", bank_account_id: bank, remittance_date: payDate });
      toast.success(res.data?.data?.message || res.data?.message || "Payment voucher raised.");
      qc.invalidateQueries();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(errorText(e, "Could not raise the voucher."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Pay remittance {remittance?.remittance_number}</DialogTitle></DialogHeader>
        <p className="text-sm text-gray-600">
          Raises a payment voucher to {remittance?.tax_authority_name} for ₦
          {Number(remittance?.total_amount || 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}. It goes
          through review, authorisation and approval like any voucher; the remittance is marked paid, and its
          withholdings remitted, when the voucher is paid.
        </p>
        <div><label className="text-sm font-medium">Pay from *</label>
          <select name="bank_account_id" className={sel} value={bank} onChange={(e) => setBank(e.target.value)}>
            <option value="">Choose the project&apos;s naira bank account…</option>
            {banks.map((b: any) => <option key={b.id} value={b.id}>{b.account_name}{b.office_name ? ` (${b.office_name})` : ""}</option>)}
          </select></div>
        <div><label className="text-sm font-medium">Payment date *</label>
          <Input name="remittance_date" type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} /></div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Raising..." : "Raise payment voucher"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
