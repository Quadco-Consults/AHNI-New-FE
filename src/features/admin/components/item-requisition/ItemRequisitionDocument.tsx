"use client";

/**
 * AHNi Store Consumables Check (store requisition form, manual p.180): requested by / dept / date,
 * the items with unit, quantity requested, quantity issued and remark, then "Approved by" and
 * "Treated by" (the store keeper who issued them).
 */
import { useParams, useRouter } from "next/navigation";
import {
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  DocumentToolbar,
  SignatureBlock,
  docDate,
  docNumber,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
import { useGetSingleItemRequisition } from "@/features/admin/controllers/itemRequisitionController";

const name = (u: any) => (u ? u.full_name || [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email : "");
const STATUS: Record<string, string> = {
  PENDING: "Waiting for approval",
  APPROVED: "Approved, waiting to be issued",
  ISSUED: "Issued",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

export default function ItemRequisitionDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data, isLoading, error } = useGetSingleItemRequisition(id || "", !!id);
  const r: any = (data as any)?.data;
  const issued = r?.status === "ISSUED";

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <DocumentToolbar onBack={() => router.back()} onPrint={r ? () => window.print() : undefined} printLabel="Print or save as PDF" />
      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !r ? (
        <p className="text-center text-sm text-gray-600">This requisition could not be loaded.</p>
      ) : (
        <DocumentPage>
          <DocumentHeader
            title="Store Consumables Check"
            subtitle="Store requisition"
            reference={r.requisition_number || String(r.id).slice(0, 8).toUpperCase()}
            referenceLabel="Requisition no."
            date={r.created_datetime}
          />
          <DocSection>
            <DocFields
              rows={[
                ["Requested by", name(r.created_by)],
                ["Dept", r.department?.name || ""],
                ["Date", docDate(r.created_datetime)],
                ["Store", r.store_detail ? `${r.store_detail.name} (${r.store_detail.code})` : r.store_name || ""],
              ]}
            />
          </DocSection>
          <DocSection title="Items">
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={docTh}>S/N</th>
                  <th className={docTh}>Description of items</th>
                  <th className={docTh}>Unit</th>
                  <th className={docThRight}>Qty requested</th>
                  <th className={docThRight}>Qty issued</th>
                  <th className={docTh}>Remark</th>
                </tr>
              </thead>
              <tbody>
                {[...(r.consummables || [])].sort((x: any, y: any) => String(x.created_datetime).localeCompare(String(y.created_datetime))).map((l: any, i: number) => (
                  <tr key={l.id}>
                    <td className={docTd}>{i + 1}</td>
                    <td className={docTd}>{l.item?.name}</td>
                    <td className={docTd}>{l.item?.uom || ""}</td>
                    <td className={docTdRight}>{docNumber(l.quantity)}</td>
                    <td className={docTdRight}>{issued ? docNumber(l.quantity) : ""}</td>
                    <td className={docTd}>{i === 0 ? r.note || "" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DocSection>
          <SignatureBlock
            columns={3}
            signatories={[
              { label: "Requested by", name: name(r.created_by), date: r.created_datetime, done: true, doneText: "Submitted in AHNi ERP" },
              {
                label: "Approved by",
                name: name(r.approved_by) || name(r.approver_detail),
                date: r.approved_datetime,
                done: !!r.approved_datetime,
                doneText: "Approved in AHNi ERP",
              },
              { label: "Treated by", name: name(r.issued_by), date: r.issued_datetime, done: issued, doneText: "Issued from the store in AHNi ERP" },
            ]}
          />
          <DocumentFooter note={`Status: ${STATUS[r.status] || r.status}.`} />
        </DocumentPage>
      )}
    </div>
  );
}
