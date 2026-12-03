"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import VendorAxiosWithToken from "@/constants/api_management/VendorHttpHelper";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LoadingSpinner } from "@/components/Loading";
import TermsAndConditions from "@/features/procurement/components/purchase-order/[id]/TermsAndConditions";

const naira = (v: unknown) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 2 }).format(
    Number.isFinite(Number(v)) ? Number(v) : 0
  );
const day = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "-";

/** One purchase order, as the supplier sees it, with the option to accept it. */
export default function VendorPurchaseOrderPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  const { data: po, isLoading, error } = useQuery({
    queryKey: ["vendor-purchase-order", id],
    queryFn: async () => {
      const res = await VendorAxiosWithToken.get(`/procurements/vendor/purchase-orders/${id}/`);
      return res.data?.data ?? res.data;
    },
    enabled: !!id,
  });

  const accept = useMutation({
    mutationFn: async () =>
      VendorAxiosWithToken.post(`/procurements/vendor/purchase-orders/${id}/acknowledge/`, {
        vendor_notes: notes,
        terms_accepted: termsAccepted,
        ...(deliveryDate ? { estimated_delivery_date: deliveryDate } : {}),
      }),
    onSuccess: async () => {
      toast.success("Purchase order accepted. AHNi has been notified.");
      await queryClient.invalidateQueries({ queryKey: ["vendor-purchase-order", id] });
      await queryClient.invalidateQueries({ queryKey: ["vendor-purchase-orders"] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || "The purchase order could not be accepted. Please try again."),
  });

  if (isLoading) return <div className="flex justify-center py-20"><LoadingSpinner /></div>;
  if (error || !po)
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => router.push("/vendor-portal/purchase-orders")}><ArrowLeft className="mr-2 h-4 w-4" />Back to purchase orders</Button>
        <p className="text-gray-600">This purchase order could not be found.</p>
      </div>
    );

  const lines: any[] = po.line_items || [];
  const grns: any[] = po.grns || [];
  const payments: any[] = po.payments || [];
  const awaitingAcceptance = po.status === "APPROVED";

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => router.push("/vendor-portal/purchase-orders")}>
        <ArrowLeft className="mr-2 h-4 w-4" />Back to purchase orders
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{po.purchase_order_number}</h1>
          <p className="text-gray-600">{po.solicitation?.title || "Purchase order"}{po.solicitation?.rfq_id ? ` (${po.solicitation.rfq_id})` : ""}</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={awaitingAcceptance ? "destructive" : "secondary"}>{po.status_info?.text || po.status}</Badge>
          <Button variant="outline" onClick={() => router.push(`/vendor-portal/purchase-orders/${id}/document`)}>
            View purchase order
          </Button>
        </div>
      </div>

      {awaitingAcceptance && (
        <Card className="border-[#FD4A36] bg-[#fff4f2]">
          <CardHeader><CardTitle className="text-lg">Please accept this purchase order</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-700">
              By accepting, you confirm you will supply the items below at the prices shown and deliver them
              {po.delivery_lead_time ? ` within ${po.delivery_lead_time}` : ""}.
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="po-delivery" className="text-sm font-medium text-gray-800">Expected delivery date (optional)</label>
                <input id="po-delivery" type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="po-notes" className="text-sm font-medium text-gray-800">Note to AHNi (optional)</label>
                <Textarea id="po-notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 bg-white" />
              </div>
            </div>
            <div className="rounded-md border border-gray-200 bg-white px-4">
              {/* the full terms, in the order itself: the supplier reads everything they accept */}
              <TermsAndConditions showActions={false} />
            </div>
            <label className="flex items-start gap-2 text-sm text-gray-800">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-red-600" checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)} />
              <span>I have read and accept AHNi&apos;s Standard Purchase Order Terms and Conditions on behalf of {po.vendor?.company_name || "my company"}.</span>
            </label>
            <Button onClick={() => accept.mutate()} disabled={accept.isPending || !termsAccepted}>
              {accept.isPending ? "Accepting..." : "Accept purchase order"}
            </Button>
          </CardContent>
        </Card>
      )}


      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent className="pt-6"><p className="text-sm text-gray-500">Order value</p><p className="text-2xl font-bold">{naira(po.total_amount)}</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-sm text-gray-500">Deliver to</p><p className="font-semibold">{po.location?.name || "-"}</p><p className="text-sm text-gray-600">{po.delivery_lead_time || ""}</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-sm text-gray-500">Payment terms</p><p className="font-semibold">{po.payment_terms || "-"}</p><p className="text-sm text-gray-600">Ordered {day(po.purchase_date)}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">Items</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-gray-500"><th className="py-2">Item</th><th className="py-2 text-right">Ordered</th><th className="py-2 text-right">Delivered</th><th className="py-2 text-right">Outstanding</th><th className="py-2 text-right">Unit price</th><th className="py-2 text-right">Total</th></tr></thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id} className="border-b last:border-0">
                  <td className="py-2">{l.item?.name || l.description}{l.uom ? <span className="text-gray-500"> ({l.uom})</span> : null}</td>
                  <td className="py-2 text-right tabular-nums">{Number(l.quantity).toLocaleString("en-NG")}</td>
                  <td className="py-2 text-right tabular-nums">{Number(l.quantity_delivered || 0).toLocaleString("en-NG")}</td>
                  <td className={`py-2 text-right tabular-nums ${Number(l.quantity_outstanding) > 0 ? "font-semibold text-[#0C2957]" : "text-gray-500"}`}>{Number(l.quantity_outstanding ?? l.quantity).toLocaleString("en-NG")}</td>
                  <td className="py-2 text-right tabular-nums">{naira(l.unit_price)}</td>
                  <td className="py-2 text-right tabular-nums">{naira(l.total_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-lg">Payments</CardTitle></CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <p className="text-sm text-gray-600">
              {grns.some((g: any) => g.status === "accepted")
                ? "AHNi pays within the payment terms once your delivery has been accepted and your invoice received."
                : "Payment follows delivery and acceptance of the goods."}
            </p>
          ) : (
            <ul className="space-y-3 text-sm">
              {payments.map((p: any) => (
                <li key={p.id} className="border-b pb-3 last:border-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{p.reference || "Payment"}{p.invoice_number ? <span className="font-normal text-gray-500"> · invoice {p.invoice_number}</span> : null}</p>
                    <Badge variant="secondary">{p.stage}{p.paid_date ? ` ${day(p.paid_date)}` : ""}</Badge>
                  </div>
                  {p.net_amount && (
                    <div className="mt-2 grid grid-cols-3 gap-2 text-gray-600">
                      <span>Gross <span className="block font-medium text-gray-900 tabular-nums">{naira(p.gross_amount)}</span></span>
                      <span>Withholding tax <span className="block font-medium text-gray-900 tabular-nums">{naira(p.wht)}</span></span>
                      <span>Paid to you <span className="block font-semibold text-[#0C2957] tabular-nums">{naira(p.net_amount)}</span></span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-lg">Deliveries</CardTitle></CardHeader>
        <CardContent>
          {grns.length === 0 ? (
            <p className="text-sm text-gray-600">{po.delivery_status?.message || "No deliveries recorded yet."}</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {grns.map((g: any) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 last:border-0">
                  <div>
                    <p className="font-medium">{g.grn_number}</p>
                    <p className="text-xs text-gray-500">
                      {g.quantity_received ? `${Number(g.quantity_received).toLocaleString("en-NG")} received` : ""}
                      {g.delivery_date ? ` · delivered ${day(g.delivery_date)}` : ""}
                      {g.invoice_number ? ` · invoice ${g.invoice_number}` : ""}
                    </p>
                  </div>
                  <Badge variant={g.status === "rejected" ? "destructive" : "secondary"}>
                    {({ pending: "Awaiting inspection", received: "Awaiting inspection", accepted: "Accepted", rejected: "Not accepted" } as Record<string, string>)[g.status] || g.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {!awaitingAcceptance && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Terms and conditions</CardTitle>
            <p className="text-sm text-gray-600">
              This order is governed by AHNi&apos;s Standard Purchase Order Terms and Conditions
              {po.terms_accepted_at ? `, accepted on ${day(po.terms_accepted_at)}` : ""}.
            </p>
          </CardHeader>
          <CardContent><TermsAndConditions showActions={false} /></CardContent>
        </Card>
      )}
    </div>
  );
}
