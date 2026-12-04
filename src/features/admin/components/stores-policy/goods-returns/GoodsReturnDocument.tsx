"use client";

/** AHNi "Return/Repair to Vendor" form for one return: view, print or save as PDF. */
import { useParams, useRouter } from "next/navigation";
import {
  DocFields,
  DocSection,
  DocTextBlock,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  DocumentToolbar,
  SignatureBlock,
  docDate,
  docMoney,
  docNumber,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
import {
  RETURN_REASONS,
  RETURN_REMEDIES,
  RETURN_STATUS,
  goodsReturns,
  labelOf,
  useGrn,
} from "@/features/admin/controllers/storesPolicyController";

export default function GoodsReturnDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data: r, isLoading, error } = goodsReturns.useOne(id);
  const { grn } = useGrn(r?.grn);

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} printLabel="Print or save as PDF" />
      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !r ? (
        <p className="text-center text-sm text-gray-600">This return could not be loaded.</p>
      ) : (
        <DocumentPage>
          <DocumentHeader
            title="Return/Repair to Vendor"
            reference={r.return_number}
            referenceLabel="Return no."
            date={r.created_datetime}
            meta={[["RGA no.", r.rga_number || "-"]]}
          />
          <DocSection title="Vendor and order">
            <DocFields
              rows={[
                ["Vendor", r.vendor],
                ["Purchase order", r.purchase_order],
                ["Goods received note", grn?.number],
                ["Store", grn?.store],
                ["Return date", docDate(r.return_date)],
                ["Shipping paid by", r.shipping_paid_by_vendor ? "Vendor" : "AHNi"],
              ]}
            />
          </DocSection>
          <DocSection title="Items returned">
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={docTh}>S/N</th>
                  <th className={docTh}>Item description</th>
                  <th className={docThRight}>Qty received</th>
                  <th className={docThRight}>Qty returned</th>
                  <th className={docThRight}>Unit value</th>
                  <th className={docThRight}>Value</th>
                </tr>
              </thead>
              <tbody>
                {r.items.map((it, i) => (
                  <tr key={it.id}>
                    <td className={docTd}>{i + 1}</td>
                    <td className={docTd}>{it.item_name}</td>
                    <td className={docTdRight}>{docNumber(it.received)}</td>
                    <td className={docTdRight}>{docNumber(it.quantity)}</td>
                    <td className={docTdRight}>{docMoney(it.unit_value)}</td>
                    <td className={docTdRight}>{docMoney(it.value)}</td>
                  </tr>
                ))}
                <tr>
                  <td className={`${docTd} font-bold`} colSpan={5}>
                    Total value
                  </td>
                  <td className={`${docTdRight} font-bold`}>{docMoney(r.total_value, "NGN ")}</td>
                </tr>
              </tbody>
            </table>
          </DocSection>
          <DocSection title="Reason and remedy">
            <DocFields
              rows={[
                ["Reason for return", labelOf(RETURN_REASONS, r.reason)],
                ["Remedy requested", labelOf(RETURN_REMEDIES, r.remedy)],
              ]}
            />
            <DocTextBlock label="Details">{r.reason_details}</DocTextBlock>
            {r.outcome_note && <DocTextBlock label="Outcome">{r.outcome_note}</DocTextBlock>}
          </DocSection>
          <SignatureBlock
            signatories={[
              { label: "Requested by", name: r.created_by_name, position: (r as any).positions?.created_by || "", date: r.created_datetime, done: true, doneText: "Raised in AHNi ERP" },
              { label: "AHNi return authorization", name: r.authorised_by_name, position: (r as any).positions?.authorised_by || "", date: r.authorised_at, done: !!r.authorised_at },
            ]}
          />
          <DocumentFooter note={`Status: ${RETURN_STATUS[r.status] || r.status}.`} />
        </DocumentPage>
      )}
    </div>
  );
}
