"use client";

/** AHNi Stock Release Form: view, print or save as PDF. */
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
  docNumber,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
import { RECIPIENT_TYPES, labelOf, stockReleases } from "@/features/admin/controllers/storesPolicyController";
import { useReleaseNames } from "./StockReleaseDetail";

export default function StockReleaseDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data: r, isLoading, error } = stockReleases.useOne(id);
  const names = useReleaseNames(r);

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} printLabel="Print or save as PDF" />
      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !r ? (
        <p className="text-center text-sm text-gray-600">This stock release could not be loaded.</p>
      ) : (
        <DocumentPage>
          <DocumentHeader
            title="Stock Release Form"
            reference={r.release_number}
            referenceLabel="Release no."
            date={r.created_datetime}
            meta={[["Waybill no.", r.waybill_number || "-"]]}
          />
          <DocSection title="Release">
            <DocFields
              rows={[
                ["From store", r.store_name],
                ["Recipient type", labelOf(RECIPIENT_TYPES, r.recipient_type)],
                ["Recipient", r.recipient_name],
                [r.recipient_type === "PARTNER" ? "Partner" : "Location", r.recipient_type === "PARTNER" ? names.partner : names.location],
                ["Receiving officer", r.receiving_officer],
                ["Project", names.project],
              ]}
            />
            <DocTextBlock label="Purpose">{r.purpose}</DocTextBlock>
          </DocSection>
          <DocSection title="Items released">
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={docTh}>S/N</th>
                  <th className={docTh}>Item description</th>
                  <th className={docThRight}>Quantity</th>
                  <th className={docTh}>Remark</th>
                </tr>
              </thead>
              <tbody>
                {r.items.map((it, i) => (
                  <tr key={it.id}>
                    <td className={docTd}>{i + 1}</td>
                    <td className={docTd}>{it.item_name}</td>
                    <td className={docTdRight}>{docNumber(it.quantity)}</td>
                    <td className={docTd}>{it.remark}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DocSection>
          <SignatureBlock
            signatories={[
              { label: "Requested by", name: r.created_by_name, position: (r as any).positions?.created_by || "", date: r.created_datetime, done: true, doneText: "Raised in AHNi ERP" },
              { label: "Approved by", name: r.approved_by_name, position: (r as any).positions?.approved_by || "", date: r.approved_at, done: !!r.approved_at },
              { label: "Released by (store)", name: r.released_by_name, position: (r as any).positions?.released_by || "", date: r.released_at, done: !!r.released_at, doneText: "Released in AHNi ERP" },
              { label: "Received by", name: r.receiving_officer, position: r.recipient_name, done: false },
            ]}
          />
          <DocumentFooter note={`Status: ${r.status.charAt(0) + r.status.slice(1).toLowerCase()}.`} />
        </DocumentPage>
      )}
    </div>
  );
}
