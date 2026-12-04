"use client";

/** AHNi Store Inspection Report: view, print or save as PDF. */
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
  docNumber,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
import { CONDITIONS, storeInspections } from "@/features/admin/controllers/storesPolicyController";

export default function StoreInspectionDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data: r, isLoading, error } = storeInspections.useOne(id);

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} printLabel="Print or save as PDF" />
      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !r ? (
        <p className="text-center text-sm text-gray-600">This inspection could not be loaded.</p>
      ) : (
        <DocumentPage>
          <DocumentHeader title="Store Inspection Report" reference={r.report_number} referenceLabel="Report no." date={r.inspection_date} dateLabel="Inspection date" />
          <DocSection title="Store">
            <DocFields
              rows={[
                ["Store", r.store_name],
                ["Inspection date", docDate(r.inspection_date)],
                ["Inspected by", r.inspected_by_name],
                ["Witnessed by", r.witnessed_by_name],
              ]}
            />
            <DocTextBlock label="General condition (storage, security, cleanliness, fire safety)">{r.general_condition}</DocTextBlock>
          </DocSection>
          <DocSection title="Stock count">
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={docTh}>S/N</th>
                  <th className={docTh}>Item</th>
                  <th className={docThRight}>System qty</th>
                  <th className={docThRight}>Physical count</th>
                  <th className={docThRight}>Variance</th>
                  <th className={docTh}>Condition</th>
                  <th className={docTh}>Remark</th>
                </tr>
              </thead>
              <tbody>
                {r.lines.map((l, i) => (
                  <tr key={l.id}>
                    <td className={docTd}>{i + 1}</td>
                    <td className={docTd}>{l.item_name}</td>
                    <td className={docTdRight}>{docNumber(l.system_quantity)}</td>
                    <td className={docTdRight}>{l.physical_count === null ? "" : docNumber(l.physical_count)}</td>
                    <td className={`${docTdRight} ${l.variance && Number(l.variance) !== 0 ? "font-bold" : ""}`}>
                      {l.variance === null ? "" : docNumber(l.variance)}
                    </td>
                    <td className={docTd}>{CONDITIONS.find((c) => c.value === l.condition)?.label}</td>
                    <td className={docTd}>{l.remark}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DocSection>
          {r.review_note && <DocTextBlock label="Review note">{r.review_note}</DocTextBlock>}
          <SignatureBlock
            columns={3}
            signatories={[
              { label: "Inspected by", name: r.inspected_by_name, position: (r as any).positions?.inspected_by || "", date: r.inspection_date, done: r.status !== "DRAFT", doneText: "Submitted in AHNi ERP" },
              { label: "Witnessed by", name: r.witnessed_by_name, position: (r as any).positions?.witnessed_by || "", date: r.status !== "DRAFT" ? r.inspection_date : null, done: r.status !== "DRAFT", doneText: "Named in AHNi ERP" },
              { label: "Reviewed by", name: r.reviewed_by_name, position: (r as any).positions?.reviewed_by || "", date: r.reviewed_at, done: r.status === "REVIEWED", doneText: "Reviewed in AHNi ERP" },
            ]}
          />
          <DocumentFooter note={`Status: ${r.status.charAt(0) + r.status.slice(1).toLowerCase()}.`} />
        </DocumentPage>
      )}
    </div>
  );
}
