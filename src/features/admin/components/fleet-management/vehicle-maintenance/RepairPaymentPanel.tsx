"use client";

/**
 * After the repair: record the vendor that did it, the actual cost and the work done; then raise the
 * payment on the vendor's invoice (which must equal the actual cost). Raised by a user, once.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

export default function RepairPaymentPanel({ ticket, onChange }: { ticket: any; onChange?: () => void }) {
  const queryClient = useQueryClient();
  const [vendors, setVendors] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [repair, setRepair] = useState({ vendor: "", actual_cost: "", completed_date: localISODate(), notes: "" });
  const [invoice, setInvoice] = useState({ number: "", date: localISODate(), amount: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    AxiosWithToken.get("/procurements/vendors/", { params: { page: 1, size: 500 } })
      .then((r: any) => setVendors(r?.data?.data?.results || r?.data?.results || []))
      .catch(() => setVendors([]));
  }, []);

  if (!ticket || ticket.status !== "APPROVED") return null;
  const repaired = !!ticket.completed_date;
  const paid = !!ticket.payment_request;

  const call = async (path: string, body: any, ok: string) => {
    setBusy(true);
    try {
      const r = await AxiosWithToken.post(`/admins/fleets/vehicles/maintenance/tickets/${ticket.id}/${path}/`, body);
      toast.success(r?.data?.message || ok);
      queryClient.invalidateQueries();
      onChange?.();
    } catch (e) {
      toast.error(errorOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-lg border p-4 text-sm">
      <p className="font-semibold">Repair &amp; payment</p>
      {!repaired && (
        <div className="space-y-2">
          <p className="text-xs text-gray-500">When the vendor has finished the repair, record it here (estimate: {naira(ticket.cost_estimate)}).</p>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="text-xs text-gray-500">Repair vendor</label>
              <div className="flex gap-2">
                <Input placeholder="Search vendors" value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 w-40" />
                <select className="h-9 rounded-md border px-2" value={repair.vendor} onChange={(e) => setRepair({ ...repair, vendor: e.target.value })}>
                  <option value="">Choose…</option>
                  {vendors
                    // the vendors API ignores ?search=, so narrow the list here too
                    .filter((v: any) => !search || String(v.company_name || v.name || "").toLowerCase().includes(search.toLowerCase()))
                    .map((v: any) => <option key={v.id} value={v.id}>{v.company_name || v.name}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-500">Actual cost (₦)</label>
              <Input type="number" step="0.01" value={repair.actual_cost} onChange={(e) => setRepair({ ...repair, actual_cost: e.target.value })} className="h-9 w-36" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Completed on</label>
              <Input type="date" max={localISODate()} value={repair.completed_date} onChange={(e) => setRepair({ ...repair, completed_date: e.target.value })} className="h-9 w-40" />
            </div>
            <div className="min-w-[14rem] flex-1">
              <label className="text-xs text-gray-500">Work done</label>
              <Input value={repair.notes} onChange={(e) => setRepair({ ...repair, notes: e.target.value })} className="h-9" />
            </div>
            <Button size="sm" disabled={busy || !repair.vendor || !repair.actual_cost} onClick={() => call("complete-repair", repair, "Repair recorded")}>
              Mark repaired
            </Button>
          </div>
        </div>
      )}
      {repaired && (
        <p>
          Repaired on {ticket.completed_date} by {ticket.vendor_name || "the vendor"} for <b>{naira(ticket.actual_cost)}</b>
          {ticket.completion_notes ? ` - ${ticket.completion_notes}` : ""}.
        </p>
      )}
      {repaired && !paid && (
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="text-xs text-gray-500">Vendor invoice number</label>
            <Input value={invoice.number} onChange={(e) => setInvoice({ ...invoice, number: e.target.value })} className="h-9 w-44" />
          </div>
          <div>
            <label className="text-xs text-gray-500">Invoice date</label>
            <Input type="date" value={invoice.date} onChange={(e) => setInvoice({ ...invoice, date: e.target.value })} className="h-9 w-40" />
          </div>
          <div>
            <label className="text-xs text-gray-500">Invoice amount (₦)</label>
            <Input type="number" step="0.01" value={invoice.amount} onChange={(e) => setInvoice({ ...invoice, amount: e.target.value })} className="h-9 w-36" />
          </div>
          <Button size="sm" disabled={busy || !invoice.number || !invoice.amount}
            onClick={() => call("raise-payment", { invoice_number: invoice.number, invoice_date: invoice.date, invoice_amount: invoice.amount }, "Payment raised")}>
            Raise payment
          </Button>
          <p className="w-full text-xs text-gray-500">The invoice must equal the actual cost ({naira(ticket.actual_cost)}).</p>
        </div>
      )}
      {paid && (
        <p className="text-green-700">
          Payment request raised for this repair.{" "}
          {/* the requester names its reviewer, authoriser and approver there */}
          <a className="underline" href={`/dashboard/admin/payment-request/${typeof ticket.payment_request === "object" ? ticket.payment_request?.id : ticket.payment_request}`}>
            Open it to name its approvers
          </a>
        </p>
      )}
    </div>
  );
}
