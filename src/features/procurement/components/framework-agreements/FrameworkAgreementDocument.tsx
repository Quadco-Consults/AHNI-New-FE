"use client";

/** Framework agreement summary as a printable AHNi document. */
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
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
import { frameworkAgreements } from "@/features/procurement/controllers/frameworkAgreementController";

export default function FrameworkAgreementDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data: fa, isLoading, error } = frameworkAgreements.useOne(id);

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} printLabel="Print or save as PDF" />
      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !fa ? (
        <p className="text-center text-sm text-gray-600">This agreement could not be loaded.</p>
      ) : (
        <DocumentPage>
          <DocumentHeader
            title="Framework Agreement Summary"
            subtitle={fa.title}
            reference={fa.agreement_number}
            referenceLabel="Agreement no."
            date={fa.approved_at}
            dateLabel="Approved"
          />
          <DocSection title="Agreement">
            <DocFields
              rows={[
                ["Supplier", fa.vendor_name],
                ["Category", fa.category],
                ["Start date", docDate(fa.start_date)],
                ["End date", docDate(fa.end_date)],
                ["Ceiling amount", docMoney(fa.ceiling_amount, "NGN ")],
                ["Ordered to date", docMoney(fa.ordered, "NGN ")],
                ["Delivery lead time", fa.delivery_lead_time],
                ["Status", fa.status_display],
              ]}
            />
            <DocTextBlock label="Scope of work">{fa.scope_of_work}</DocTextBlock>
          </DocSection>
          <DocSection title="Agreed prices">
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={docTh}>S/N</th>
                  <th className={docTh}>Description</th>
                  <th className={docTh}>Unit</th>
                  <th className={docThRight}>Unit price (NGN)</th>
                </tr>
              </thead>
              <tbody>
                {fa.items.map((it, i) => (
                  <tr key={it.id}>
                    <td className={docTd}>{i + 1}</td>
                    <td className={docTd}>{it.description}</td>
                    <td className={docTd}>{it.uom}</td>
                    <td className={docTdRight}>{docMoney(it.unit_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DocSection>
          <DocSection title="Terms">
            <DocTextBlock label="Delivery locations">{fa.delivery_locations}</DocTextBlock>
            <DocTextBlock label="Warranty">{fa.warranty}</DocTextBlock>
            <DocTextBlock label="Payment terms">{fa.payment_terms}</DocTextBlock>
            <DocTextBlock label="Key terms (confidentiality, disputes, intellectual property, liability, venue of law, work standards)">{fa.key_terms}</DocTextBlock>
            {fa.decision_comment && <DocTextBlock label="Decision comment">{fa.decision_comment}</DocTextBlock>}
          </DocSection>
          <SignatureBlock
            signatories={[
              { label: "Prepared by (Procurement)", name: fa.requested_by_name, done: fa.status !== "DRAFT", doneText: "Submitted in AHNi ERP" },
              { label: "Approved by (Managing Director)", name: fa.approved_by_name, date: fa.approved_at, done: !!fa.approved_at },
            ]}
          />
          <DocumentFooter note="Purchase orders under this agreement are call-offs: no new tender, at or below the agreed prices, within the dates and ceiling." />
        </DocumentPage>
      )}
    </div>
  );
}
