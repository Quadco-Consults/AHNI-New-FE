"use client";

/**
 * Pay a service vendor under its SLA for a month (security, internet, cleaning...), on the vendor's
 * invoice - raised by a user. Once per agreement per month; the invoice must equal the SLA's monthly
 * cost when one is set.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { localISODate } from "@/utils/localDate";

const errorOf = (e: any) => {
  const d = e?.response?.data;
  const errs = d?.errors;
  if (errs && typeof errs === "object") {
    const first: any = Object.values(errs).flat()[0];
    if (first) return String(first?.detail || first);
  }
  return d?.message || d?.detail || "The request failed.";
};
const naira = (v: any) => `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function RaiseSlaPaymentDialog({ agreement }: { agreement: any }) {
  const [open, setOpen] = useState(false);
  const [fcos, setFcos] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [form, setForm] = useState({
    month: localISODate().slice(0, 7), invoice_number: "", invoice_date: localISODate(),
    invoice_amount: agreement?.monthly_cost ? String(agreement.monthly_cost) : "", fco_id: "",
  });
  const [busy, setBusy] = useState(false);

  const loadHistory = () =>
    AxiosWithToken.get("/admins/sla-payments/", { params: { agreement: agreement.id } })
      .then((r: any) => {
        const d = r?.data?.data?.data || r?.data?.data || r?.data;
        setHistory(d?.results || []);
      })
      .catch(() => setHistory([]));

  useEffect(() => {
    if (!open) return;
    AxiosWithToken.get("finance/fco-numbers/", { params: { page: 1, size: 500 } })
      .then((r: any) => setFcos(r?.data?.data?.results || r?.data?.results || []))
      .catch(() => setFcos([]));
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // only an active / approved SLA with a vendor is billed monthly
  if (!agreement?.vendor || (agreement.type && agreement.type !== "SLA") || !["ACTIVE", "APPROVED"].includes(agreement.status)) return null;

  const submit = async () => {
    setBusy(true);
    try {
      const r = await AxiosWithToken.post("/admins/sla-payments/", { agreement: agreement.id, ...form });
      toast.success(r?.data?.message || "Payment raised");
      setForm({ ...form, invoice_number: "" });
      loadHistory();
    } catch (e) {
      toast.error(errorOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button className="w-full flex items-center justify-start gap-2" variant="ghost" onClick={() => setOpen(true)}>
        Raise monthly payment
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Monthly payment - {agreement.entity_name || agreement.provider || "vendor"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <p className="text-xs text-gray-500">
              {agreement.monthly_cost ? `Monthly cost under the SLA: ${naira(agreement.monthly_cost)}.` : "The SLA has no monthly cost set; enter the invoice amount."}
              {" "}Each month can be raised once.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500">Month of service</label>
                <Input type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
              </div>
              <div>
                <label className="text-xs text-gray-500">Charged to (FCO)</label>
                <select className="h-10 w-full rounded-md border px-2" value={form.fco_id} onChange={(e) => setForm({ ...form, fco_id: e.target.value })}>
                  <option value="">Choose…</option>
                  {fcos.map((f: any) => <option key={f.id} value={f.id}>{f.name || f.code}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500">Invoice number</label>
                <Input value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} />
              </div>
              <div>
                <label className="text-xs text-gray-500">Invoice date</label>
                <Input type="date" value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} />
              </div>
              <div>
                <label className="text-xs text-gray-500">Invoice amount (₦)</label>
                <Input type="number" step="0.01" value={form.invoice_amount} onChange={(e) => setForm({ ...form, invoice_amount: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>Close</Button>
              <Button disabled={busy || !form.invoice_number || !form.invoice_amount || !form.fco_id} onClick={submit}>Raise payment</Button>
            </div>
            <div>
              <p className="font-medium">Raised under this agreement</p>
              {history.length === 0 ? (
                <p className="text-xs text-gray-500">None yet.</p>
              ) : (
                <table className="w-full text-xs">
                  <tbody>
                    {history.map((h) => (
                      <tr key={h.id} className="border-t">
                        <td className="p-1">{h.billing_month ? String(h.billing_month).slice(0, 7) : "-"}</td>
                        <td className="p-1">{h.invoice_number}</td>
                        <td className="p-1 text-right">{naira(h.amount)}</td>
                        <td className="p-1">{h.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
