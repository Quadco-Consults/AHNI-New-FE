"use client";

/**
 * Raise payment for a fuel vendor's invoice (raised by a user, never automatically).
 * The vendor bills monthly with the fuel vouchers used and the vehicles: tick those vouchers among the
 * vendor's approved, unpaid fuel records, enter the invoice; the invoice must equal the ticked vouchers.
 * One payment request is raised per FCO and the vouchers are marked paid.
 */
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { localISODate } from "@/utils/localDate";

const naira = (v: any) => `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const errorOf = (e: any) => {
  const d = e?.response?.data;
  const errs = d?.errors;
  if (errs && typeof errs === "object") {
    const first: any = Object.values(errs).flat()[0];
    if (first) return String(first?.detail || first);
  }
  return d?.message || d?.detail || "The request failed.";
};

export default function RaiseFuelPaymentDialog({ vendorId, vendorName }: { vendorId: string; vendorName?: string }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  // blank = every approved, unpaid voucher (an invoice can include late vouchers from earlier months)
  const [month, setMonth] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [invoice, setInvoice] = useState({ number: "", date: localISODate(), amount: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    AxiosWithToken.get("/admins/fleets/fuel-consumptions/unbilled/", { params: { vendor: vendorId, month: month || undefined } })
      .then((r: any) => {
        const d = r?.data?.data?.data || r?.data?.data || r?.data;
        setRows(d?.results || []);
        setTicked({});
      })
      .catch((e) => { setRows([]); toast.error(errorOf(e)); })
      .finally(() => setLoading(false));
  }, [open, month, vendorId]);

  const tickedRows = rows.filter((r) => ticked[r.id]);
  const total = useMemo(() => tickedRows.reduce((t, r) => t + Number(r.amount || 0), 0), [tickedRows]);
  const diff = invoice.amount ? Number(invoice.amount) - total : 0;
  const matches = !!invoice.amount && Math.abs(diff) < 0.005 && tickedRows.length > 0;

  const submit = async () => {
    setBusy(true);
    try {
      const r = await AxiosWithToken.post("/admins/fleets/fuel-consumptions/raise-payment/", {
        vendor: vendorId,
        record_ids: tickedRows.map((x) => x.id),
        invoice_number: invoice.number,
        invoice_date: invoice.date,
        invoice_amount: invoice.amount,
      });
      toast.success(r?.data?.message || "Payment raised");
      queryClient.invalidateQueries({ queryKey: ["fuelVendors"] });
      setOpen(false);
      setInvoice({ number: "", date: localISODate(), amount: "" });
    } catch (e) {
      toast.error(errorOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>Raise payment from invoice</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Fuel invoice{vendorName ? ` - ${vendorName}` : ""}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="text-xs text-gray-500">Month of the vouchers (optional)</label>
                <div className="flex gap-2">
                  <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="h-9 w-44" />
                  {month && <Button size="sm" variant="ghost" onClick={() => setMonth("")}>All months</Button>}
                </div>
              </div>
              <p className="text-xs text-gray-500">Tick the vouchers listed on the vendor&apos;s invoice (approved, not yet paid).</p>
            </div>
            <div className="max-h-72 overflow-auto rounded border">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 text-left">
                  <tr>
                    <th className="p-2"></th><th className="p-2">Date</th><th className="p-2">Voucher</th><th className="p-2">Vehicle</th>
                    <th className="p-2 text-right">Litres</th><th className="p-2 text-right">Price/L</th><th className="p-2 text-right">Amount</th><th className="p-2">FCO</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && <tr><td className="p-2 text-gray-500" colSpan={8}>Loading…</td></tr>}
                  {!loading && rows.length === 0 && <tr><td className="p-2 text-gray-500" colSpan={8}>No approved, unpaid vouchers for this vendor{month ? " in the month" : ""}.</td></tr>}
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t">
                      <td className="p-2"><input type="checkbox" checked={!!ticked[r.id]} onChange={(e) => setTicked({ ...ticked, [r.id]: e.target.checked })} /></td>
                      <td className="p-2">{r.date}</td>
                      <td className="p-2">{r.fuel_coupon && r.fuel_coupon !== "null" ? r.fuel_coupon : "-"}</td>
                      <td className="p-2">{r.vehicle}{r.plate_number ? ` (${r.plate_number})` : ""}</td>
                      <td className="p-2 text-right">{r.quantity}</td>
                      <td className="p-2 text-right">{naira(r.price_per_litre)}</td>
                      <td className="p-2 text-right">{naira(r.amount)}</td>
                      <td className="p-2">{r.fco || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="text-xs text-gray-500">Invoice number</label>
                <Input value={invoice.number} onChange={(e) => setInvoice({ ...invoice, number: e.target.value })} className="h-9 w-44" />
              </div>
              <div>
                <label className="text-xs text-gray-500">Invoice date</label>
                <Input type="date" value={invoice.date} onChange={(e) => setInvoice({ ...invoice, date: e.target.value })} className="h-9 w-44" />
              </div>
              <div>
                <label className="text-xs text-gray-500">Invoice amount (₦)</label>
                <Input type="number" step="0.01" value={invoice.amount} onChange={(e) => setInvoice({ ...invoice, amount: e.target.value })} className="h-9 w-44" />
              </div>
              <div className="text-xs">
                <div>Ticked: {tickedRows.length} voucher(s), {naira(total)}</div>
                {invoice.amount && (
                  <div className={matches ? "text-green-700" : "text-red-600"}>
                    {matches ? "Matches the invoice" : `Difference ${naira(diff)}`}
                  </div>
                )}
              </div>
            </div>
            <p className="text-xs text-gray-500">Each fill-up is charged to its vehicle's project and fuel class; one payment request is raised per project, all quoting this invoice.</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>Close</Button>
              <Button disabled={busy || !matches || !invoice.number} onClick={submit}>Raise payment</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
