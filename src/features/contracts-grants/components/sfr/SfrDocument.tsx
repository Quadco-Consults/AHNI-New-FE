"use client";

/** The Sub-recipient Financial Report as a printable AHNi document. */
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
import { RECIPIENT_TYPES, monthLabel, sfrs } from "@/features/contracts-grants/controllers/sfrController";

export default function SfrDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data: s, isLoading, error } = sfrs.useOne(id);

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} printLabel="Print or save as PDF" />
      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !s ? (
        <p className="text-center text-sm text-gray-600">This SFR could not be loaded.</p>
      ) : (
        <DocumentPage wide>
          <DocumentHeader
            title="Sub-recipient Financial Report"
            subtitle={`Reporting period: ${docDate(s.period_start)} to ${docDate(s.period_end)} (${monthLabel(s.period_end)})`}
            reference={s.sfr_number}
            referenceLabel="SFR no."
            date={s.received_date}
            dateLabel="Received"
            meta={[
              ["Due", docDate(s.due_date)],
              ["Currency", s.currency],
            ]}
          />
          <DocSection title="Sub-award">
            <DocFields
              rows={[
                ["Sub-award", s.award_label],
                ["Recipient type", RECIPIENT_TYPES.find((t) => t.value === s.recipient_type)?.label],
                ["Status", s.status_display],
                ["Received on", docDate(s.received_date)],
              ]}
            />
          </DocSection>
          <DocSection title="Expenditure by budget line">
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={docTh}>Line</th>
                  <th className={docTh}>Description</th>
                  <th className={docThRight}>Budget</th>
                  <th className={docThRight}>Previously reported</th>
                  <th className={docThRight}>This period</th>
                  <th className={docThRight}>Cumulative</th>
                  <th className={docThRight}>Balance</th>
                </tr>
              </thead>
              <tbody>
                {s.lines.map((l) => (
                  <tr key={l.id}>
                    <td className={docTd}>{l.line_code}</td>
                    <td className={docTd}>{l.description}</td>
                    <td className={docTdRight}>{docMoney(l.budget)}</td>
                    <td className={docTdRight}>{docMoney(l.previously_reported)}</td>
                    <td className={docTdRight}>{docMoney(l.this_period)}</td>
                    <td className={docTdRight}>{docMoney(l.cumulative)}</td>
                    <td className={docTdRight}>{docMoney(l.balance)}</td>
                  </tr>
                ))}
                <tr className="font-bold">
                  <td className={docTd} colSpan={2}>
                    Total
                  </td>
                  <td className={docTdRight}>{docMoney(s.totals.budget)}</td>
                  <td className={docTdRight}>{docMoney(Number(s.totals.cumulative) - Number(s.totals.expended_this_period))}</td>
                  <td className={docTdRight}>{docMoney(s.totals.expended_this_period)}</td>
                  <td className={docTdRight}>{docMoney(s.totals.cumulative)}</td>
                  <td className={docTdRight}>{docMoney(Number(s.totals.budget) - Number(s.totals.cumulative))}</td>
                </tr>
              </tbody>
            </table>
          </DocSection>
          <DocSection title="Cash position">
            <DocFields
              columns={1}
              rows={[
                ["Opening cash on hand", docMoney(s.opening_cash, `${s.currency} `)],
                ["Funds received this period from AHNi", docMoney(s.funds_received_this_period, `${s.currency} `)],
                ["Expended this period", docMoney(s.totals.expended_this_period, `${s.currency} `)],
                ["Closing cash on hand", docMoney(s.totals.closing_cash, `${s.currency} `)],
              ]}
            />
          </DocSection>
          <DocSection title="Finance review checklist">
            <table className={docTable}>
              <tbody>
                {s.finance_checks.map((c) => (
                  <tr key={c.field}>
                    <td className={docTd}>{c.label}</td>
                    <td className={`${docTd} w-[90px] text-center`}>{c.done ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DocSection>
          {s.query_note && <DocTextBlock label="Query note">{s.query_note}</DocTextBlock>}
          <SignatureBlock
            columns={3}
            signatories={[
              { label: "Received by", name: s.signers.received.by, position: s.signers.received.position || "", date: s.signers.received.on, done: !!s.signers.received.by, doneText: "Received in AHNi ERP" },
              { label: "Programs / C&G review", name: s.signers.programs.by, position: s.signers.programs.position || "", date: s.signers.programs.on, done: !!s.signers.programs.on, doneText: "Reviewed in AHNi ERP" },
              { label: "Finance review", name: s.signers.finance.by, position: s.signers.finance.position || "", date: s.signers.finance.on, done: !!s.signers.finance.on, doneText: "Reviewed in AHNi ERP" },
              { label: "Director of Finance", name: s.signers.dof.by, position: s.signers.dof.position || "", date: s.signers.dof.on, done: !!s.signers.dof.on },
              { label: "Sub-award monitor", name: s.signers.monitor.by, position: s.signers.monitor.position || "", date: s.signers.monitor.on, done: !!s.signers.monitor.on, doneText: "Signed in AHNi ERP" },
              { label: "For the sub-recipient", done: false },
            ]}
          />
          <DocumentFooter note={`Status: ${s.status_display}.`} />
        </DocumentPage>
      )}
    </div>
  );
}
