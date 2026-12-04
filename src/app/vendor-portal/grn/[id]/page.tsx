"use client";

import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Printer } from "lucide-react";
import VendorAxiosWithToken from "@/constants/api_management/VendorHttpHelper";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/Loading";
import logo from "@/assets/svgs/logo-bg.svg";

const day = (v?: string | null) =>
  v ? new Date(v.length === 10 ? `${v}T12:00:00` : v).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "-";
const qty = (v: unknown) => Number(v || 0).toLocaleString("en-NG");

/** One goods received note, laid out as a document the supplier can print or save as PDF. */
export default function VendorGRNPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data, isLoading, error } = useQuery({
    queryKey: ["vendor-grn", id],
    queryFn: async () => (await VendorAxiosWithToken.get(`/procurements/vendor/goods-received-notes/${id}/`)).data,
    enabled: !!id,
  });
  const g = data?.data ?? data;

  if (isLoading) return <div className="flex justify-center py-20"><LoadingSpinner /></div>;
  if (error || !g?.id) return <p className="text-gray-600">This goods received note could not be found.</p>;

  const items: any[] = g.grn_items || [];
  const accepted = g.status === "accepted";
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Button variant="outline" onClick={() => router.push("/vendor-portal/grn")}><ArrowLeft className="mr-2 h-4 w-4" />All goods received notes</Button>
        <Button variant="outline" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print or save as PDF</Button>
      </div>

      <div className="mx-auto max-w-[900px] bg-white ring-1 ring-gray-200 print:ring-0">
        <div className="h-1.5 bg-[#FD4A36]" />
        <div className="px-10 py-8 text-sm text-gray-800 print:px-6">
          <div className="flex items-start justify-between gap-6">
            <div>
              <Image src={typeof logo === "string" ? logo : logo.src} alt="AHNi" width={100} height={100} />
              <p className="mt-2 font-semibold text-[#0C2957]">Achieving Health Nigeria Initiative</p>
              <p className="text-xs text-gray-500">No. 30 Anthony Enahoro Street, Utako District, Abuja</p>
            </div>
            <div className="text-right">
              <h1 className="text-xl font-semibold uppercase tracking-wide text-[#0C2957]">Goods received note</h1>
              <p className="mt-1 font-semibold">{g.grn_number}</p>
              <p className="text-xs text-gray-500">Delivered {day(g.delivery_date)}</p>
              <p className={`mt-1 text-xs font-semibold ${accepted ? "text-green-700" : g.status === "rejected" ? "text-red-700" : "text-amber-700"}`}>{g.status_info?.text || g.status}</p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-10 border-t border-gray-200 pt-6">
            <dl className="grid grid-cols-[120px_1fr] gap-y-1">
              <dt className="text-gray-500">Supplier</dt><dd>{g.purchase_order?.vendor?.company_name}</dd>
              <dt className="text-gray-500">Purchase order</dt><dd>{g.purchase_order?.purchase_order_number}</dd>
              <dt className="text-gray-500">Invoice</dt><dd>{g.invoice_number || "-"}</dd>
              <dt className="text-gray-500">Waybill</dt><dd>{g.waybill_number || "-"}</dd>
            </dl>
            <dl className="grid grid-cols-[120px_1fr] gap-y-1">
              <dt className="text-gray-500">Received at</dt><dd>{g.destination_store?.name}{g.destination_store?.location ? `, ${g.destination_store.location}` : ""}</dd>
              <dt className="text-gray-500">Received by</dt><dd>{g.received_by?.name || "-"}</dd>
              <dt className="text-gray-500">{accepted ? "Accepted by" : "Inspected by"}</dt>
              <dd>{(g.accepted_by || g.rejected_by)?.name ? `${(g.accepted_by || g.rejected_by).name}, ${day((g.accepted_by || g.rejected_by).datetime)}` : "Awaiting inspection"}</dd>
            </dl>
          </div>

          <table className="mt-8 w-full">
            <thead>
              <tr className="border-b-2 border-[#0C2957] text-left text-[11px] uppercase tracking-wider text-gray-500">
                <th className="py-2">Item</th><th className="py-2 text-right">Ordered</th><th className="py-2 text-right">Received</th><th className="py-2 text-right">Accepted</th><th className="py-2 pl-4">Remark</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id} className="border-b border-gray-200 align-top">
                  <td className="py-3">{i.purchase_order_item?.item?.name || i.purchase_order_item?.description}{i.purchase_order_item?.uom ? <span className="text-gray-500"> ({i.purchase_order_item.uom})</span> : null}</td>
                  <td className="py-3 text-right tabular-nums">{qty(i.purchase_order_item?.quantity_ordered)}</td>
                  <td className="py-3 text-right tabular-nums">{qty(i.quantity_received)}</td>
                  <td className="py-3 text-right tabular-nums">{qty(i.quantity_accepted)}</td>
                  <td className="py-3 pl-4 text-gray-600">{i.remark || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {g.remark && <p className="mt-6 whitespace-pre-line text-gray-600"><span className="font-medium text-gray-800">Remarks: </span>{g.remark}</p>}
          <p className="mt-10 text-center text-[11px] text-gray-400">
            Computer-generated goods received note. Questions: AHNiOperations@ahnigeria.org
          </p>
        </div>
      </div>
    </div>
  );
}
