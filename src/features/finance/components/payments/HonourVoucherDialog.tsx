"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useApiGet } from "@/lib/apiResource";

// An approved honour certificate is paid through a payment voucher (review / authorise / approve, the tax
// withheld, the project's bank account). "Mark as Paid" posted it to whichever accounts came first, unapproved.
export default function HonourVoucherDialog({ certificate, onOpenChange }: { certificate: any | null; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient();
  const open = !!certificate;
  const all = useApiGet<any>("finance/bank-accounts/", { size: 300 }, open).data;
  const rows: any[] = all?.results ?? (Array.isArray(all) ? all : []);
  const project = String(certificate?.project?.id ?? certificate?.project ?? "");
  const banks = rows.filter((b) => b.is_active !== false && b.account_type !== "other"
    && (b.currency || "NGN") === (certificate?.currency || "NGN") && (!project || String(b.project) === project));
  const [bank, setBank] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setBank(banks.find((b) => b.is_default)?.id ?? (banks.length === 1 ? banks[0].id : "")); }, [open, banks.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const money = (v: any) => `${certificate?.currency === "USD" ? "$" : "₦"}${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;

  const raise = async () => {
    if (!bank) return toast.error("Choose the bank account to pay from.");
    setBusy(true);
    try {
      const res = await AxiosWithToken.post(`finance/honour-certificates/${certificate.id}/raise-voucher/`, { bank_account_id: bank });
      toast.success(res.data?.message || "Payment voucher raised.");
      qc.invalidateQueries();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Could not raise the voucher.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Raise payment voucher</DialogTitle>
          <DialogDescription>{certificate?.certificate_number} - {certificate?.recipient_name}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <div className="rounded bg-green-50 p-3">
            <p className="flex justify-between"><span>Gross</span><span>{money(certificate?.amount_figures)}</span></p>
            {certificate?.is_taxable && <p className="flex justify-between"><span>Tax withheld</span><span>-{money(certificate?.tax_amount)}</span></p>}
            <p className="flex justify-between font-semibold"><span>Net to pay</span><span>{money(certificate?.net_amount)}</span></p>
          </div>
          <div>
            <label className="text-sm font-medium">Pay from *</label>
            <select name="bank_account_id" className="w-full rounded-md border px-3 py-2 text-sm" value={bank} onChange={(e) => setBank(e.target.value)}>
              <option value="">Choose the project&apos;s bank account…</option>
              {banks.map((b) => <option key={b.id} value={b.id}>{b.account_name}{b.office_name ? ` (${b.office_name})` : ""}</option>)}
            </select>
          </div>
          <p className="text-xs text-gray-600">The voucher is reviewed, authorised and approved like any other; the certificate is marked paid when the voucher is paid.</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={raise} disabled={busy}>{busy ? "Raising..." : "Raise payment voucher"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
