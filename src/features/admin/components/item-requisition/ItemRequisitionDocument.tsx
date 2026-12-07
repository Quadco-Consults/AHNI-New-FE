"use client";

/**
 * AHNi Store Consumables Check (store requisition form, manual p.180), printed in AHNi's own layout
 * by AhniStoreRequisition: requested by / sign / dept / date, the items with unit, quantity
 * requested, quantity issued and remark, then "Approved by" and "Treated by" (the store keeper who
 * issued them).
 */
import { useParams, useRouter } from "next/navigation";
import { DocumentToolbar } from "@/components/documents/DocumentShell";
import { useGetSingleItemRequisition } from "@/features/admin/controllers/itemRequisitionController";
import AhniStoreRequisition from "./AhniStoreRequisition";

const name = (u: any) =>
  !u ? "" : typeof u === "string" ? u : u.full_name || [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email || "";
const STATUS_NOTE: Record<string, string> = {
  REJECTED: "This requisition was rejected; nothing was issued.",
  CANCELLED: "This requisition was cancelled; nothing was issued.",
};

export default function ItemRequisitionDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data, isLoading, error } = useGetSingleItemRequisition(id || "", !!id);
  const r: any = (data as any)?.data;
  const issued = r?.status === "ISSUED";

  const lines = r
    ? [...(r.consummables || [])]
        .sort((x: any, y: any) => String(x.created_datetime).localeCompare(String(y.created_datetime)))
        .map((l: any, i: number) => ({
          description: l.item?.name || "",
          unit: l.item?.uom || "",
          requested: l.quantity,
          issued: issued ? l.quantity : "",
          remark: i === 0 ? r.note || "" : "",
        }))
    : [];

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <style>{`@media print { @page { size: A4; margin: 8mm; } * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`}</style>
      <DocumentToolbar onBack={() => router.back()} onPrint={r ? () => window.print() : undefined} printLabel="Print or save as PDF" />
      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !r ? (
        <p className="text-center text-sm text-gray-600">This requisition could not be loaded.</p>
      ) : (
        <div className="mx-auto max-w-[900px] bg-white shadow-sm print:max-w-none print:shadow-none">
          <AhniStoreRequisition
            date={r.created_datetime}
            reference={r.requisition_number || ""}
            store={r.store_detail?.name || r.store_name || ""}
            requestedBy={{ name: name(r.created_by), date: r.created_datetime, done: !!r.created_datetime, text: "Submitted in AHNi ERP" }}
            dept={r.department?.name || (typeof r.department === "string" ? r.department : "")}
            lines={lines}
            approved={{ name: name(r.approved_by), date: r.approved_datetime, done: !!r.approved_datetime && !!r.approved_by, text: "Approved in AHNi ERP" }}
            treated={{ name: name(r.issued_by), date: r.issued_datetime, done: issued && !!r.issued_by, text: "Issued in AHNi ERP" }}
            statusNote={STATUS_NOTE[r.status]}
          />
        </div>
      )}
    </div>
  );
}
