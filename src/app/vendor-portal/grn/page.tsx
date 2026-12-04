"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import VendorAxiosWithToken from "@/constants/api_management/VendorHttpHelper";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner } from "@/components/Loading";

const day = (v?: string | null) =>
  v ? new Date(v.length === 10 ? `${v}T12:00:00` : v).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "-";
const qty = (v: unknown) => Number(v || 0).toLocaleString("en-NG");

/** Goods received notes: what AHNi recorded receiving from the supplier, delivery by delivery. */
export default function VendorGRNListPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["vendor-grns"],
    queryFn: async () => (await VendorAxiosWithToken.get("/procurements/vendor/goods-received-notes/")).data,
  });
  const body = data?.data ?? data;
  const rows: any[] = body?.results || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Goods received notes</h1>
        <p className="text-gray-600">Each delivery AHNi has recorded against your purchase orders. Open one to view or print it.</p>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-lg">Deliveries</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-10"><LoadingSpinner /></div>
          ) : error ? (
            <p className="text-sm text-red-600">The goods received notes could not be loaded. Please try again.</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-gray-600">No deliveries have been recorded yet. A note appears here once AHNi&apos;s store has received your goods.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="py-2">Note</th><th className="py-2">Purchase order</th><th className="py-2">Delivered</th>
                    <th className="py-2">Invoice / waybill</th><th className="py-2 text-right">Quantity received</th><th className="py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((g) => (
                    <tr key={g.id} className="border-b last:border-0">
                      <td className="py-3"><Link href={`/vendor-portal/grn/${g.id}`} className="font-medium text-[#0C2957] hover:underline">{g.grn_number}</Link></td>
                      <td className="py-3">{g.purchase_order?.purchase_order_number}</td>
                      <td className="py-3">{day(g.delivery_date)}</td>
                      <td className="py-3 text-gray-600">{[g.invoice_number, g.waybill_number].filter(Boolean).join(" / ") || "-"}</td>
                      <td className="py-3 text-right tabular-nums">{qty(g.items_summary?.total_quantity_received)}</td>
                      <td className="py-3 text-right"><Badge variant={g.status === "rejected" ? "destructive" : "secondary"}>{g.status_info?.text || g.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
