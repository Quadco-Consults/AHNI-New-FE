"use client";

// AHNi's Bank Reconciliation Statement, laid out as its own template (Finance Templates: Bank
// Reconciliation Template): header, balance on the bank statement, the four lists of reconciling items with
// their totals, the adjusted balance, the cash book balance, the difference and the three signatures.
import { useParams, useRouter } from "next/navigation";
import { LoadingSpinner } from "@/components/Loading";
import { useApiGet } from "@/lib/apiResource";
import { DocumentPage, DocumentToolbar, docMoney } from "@/components/documents/DocumentShell";

type Line = { date: string | null; reference: string; party: string; description: string; amount: string };
type Section = { key: string; heading: string; columns: string[]; total_label: string; total: string; items: Line[] };
type Signer = { name: string; designation: string; date: string | null } | null;
type Doc = {
  organisation: string; cash_book: string; entity: string; title: string; state: string; currency: string; date: string;
  account_name: string; period: string; account_number: string; balance_on_statement: string; sections: Section[];
  adjusted_balance: string; book_balance: string; difference: string; prepared: Signer; reviewed: Signer; approved: Signer;
};

/** 05/26/2026 -> 26/05/2026: dates the Nigerian way, as elsewhere in AHNi's documents */
const d = (v?: string | null) => (v ? `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}` : "");
const cell = "px-1 py-0.5 align-top";
const amt = "px-1 py-0.5 text-right tabular-nums align-top";
const MIN_ROWS = 2; // the template leaves blank rows under each list

export default function BankReconciliationStatement() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const rec = useApiGet<any>(`finance/bank-reconciliations/${id}/`, {}, !!id);
  if (rec.isLoading) return <div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>;
  const doc: Doc | undefined = rec.data?.document;
  if (!doc) return <div className="p-8 text-red-600">This reconciliation could not be loaded.</div>;

  const signers: [string, Signer][] = [["Prepared by", doc.prepared], ["Reviewed by", doc.reviewed], ["Approved by", doc.approved]];
  return (
    <div className="bg-gray-50 py-6">
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} onDownload={() => window.print()} downloadLabel="Save as PDF" />
      <DocumentPage>
        <div className="text-center font-bold">{doc.organisation}</div>
        <div className="text-center">{doc.cash_book}</div>
        <div className="text-right font-bold">{doc.entity}</div>
        <div className="mt-1 text-center font-bold underline">{doc.title}</div>

        <table className="mt-4 w-full text-[13px]">
          <tbody>
            <tr>
              <td className={`${cell} font-bold`}>State</td><td className={cell}>{doc.state}</td>
              <td className={`${cell} font-bold`}>Currency:</td><td className={cell}>{doc.currency}</td>
              <td className={`${cell} font-bold`}>Date:</td><td className={cell}>{d(doc.date)}</td>
            </tr>
            <tr>
              <td className={`${cell} font-bold`}>Account Name:</td><td className={cell} colSpan={3}>{doc.account_name}</td>
              <td className={`${cell} font-bold`}>Period:</td><td className={cell}>{doc.period}</td>
            </tr>
            <tr>
              <td className={`${cell} font-bold`}>Bank Statement Date:</td><td className={cell} colSpan={3}>{doc.period}</td>
              <td className={`${cell} font-bold`}>Bank Account No.:</td><td className={cell}>{doc.account_number}</td>
            </tr>
          </tbody>
        </table>

        <table className="mt-4 w-full border-collapse text-[13px]">
          <colgroup>
            <col style={{ width: "11%" }} /><col style={{ width: "13%" }} /><col style={{ width: "20%" }} />
            <col style={{ width: "26%" }} /><col style={{ width: "13%" }} /><col style={{ width: "17%" }} />
          </colgroup>
          <tbody>
            <tr><td colSpan={5} /><td className={`${amt} font-bold`}>Amount</td></tr>
            <tr className="doc-keep">
              <td colSpan={5} className={`${cell} font-bold`}>Balance on bank statement (take from printed bank statement)</td>
              <td className={`${amt} font-bold`}>{docMoney(doc.balance_on_statement)}</td>
            </tr>
            {doc.sections.map((s) => {
              const blanks = Math.max(0, MIN_ROWS - s.items.length);
              return [
                <tr key={`${s.key}-h`} className="doc-keep"><td colSpan={6} className={`${cell} pt-3 font-bold`}>{s.heading}</td></tr>,
                <tr key={`${s.key}-c`} className="doc-keep">
                  {s.columns.map((c, i) => (
                    <td key={i} className={`${i === 4 ? amt : cell} border border-black font-bold`}>{c}</td>
                  ))}
                  <td />
                </tr>,
                ...s.items.map((l, i) => (
                  <tr key={`${s.key}-${i}`} className="doc-keep">
                    <td className={`${cell} border border-black`}>{d(l.date)}</td>
                    <td className={`${cell} border border-black`}>{l.reference}</td>
                    <td className={`${cell} border border-black`}>{s.key === "book_payment" ? l.party : l.description}</td>
                    <td className={`${cell} border border-black`}>{s.key === "book_payment" ? l.description : l.party}</td>
                    <td className={`${amt} border border-black`}>{docMoney(l.amount)}</td>
                    <td />
                  </tr>
                )),
                ...Array.from({ length: blanks }, (_, i) => (
                  <tr key={`${s.key}-b${i}`}>
                    {Array.from({ length: 5 }, (_, j) => <td key={j} className={`${cell} border border-black`}>&nbsp;</td>)}
                    <td />
                  </tr>
                )),
                <tr key={`${s.key}-t`} className="doc-keep">
                  <td colSpan={5} className={`${amt} font-bold`}>{s.total_label}</td>
                  <td className={`${amt} font-bold`}>{docMoney(s.total)}</td>
                </tr>,
              ];
            })}
            <tr className="doc-keep">
              <td colSpan={5} className={`${amt} pt-3 font-bold`}>Adjusted balance on the bank statement:</td>
              <td className={`${amt} pt-3 font-bold border-t border-black`}>{docMoney(doc.adjusted_balance)}</td>
            </tr>
            <tr className="doc-keep">
              <td colSpan={5} className={`${cell} pt-3 font-bold`}>Balance on bankbook: (from the Cash Book)</td>
              <td className={`${amt} pt-3 font-bold`}>{docMoney(doc.book_balance)}</td>
            </tr>
            <tr className="doc-keep">
              <td colSpan={5} className={`${cell} pt-3 font-bold`}>
                Difference (+ More in Bank A/C than Cash Book / Cash Book higher than Bank A/C)
              </td>
              <td className={`${amt} pt-3 font-bold border-t-2 border-double border-black`}>{docMoney(doc.difference)}</td>
            </tr>
          </tbody>
        </table>

        <table className="doc-keep mt-8 w-full border-collapse text-[13px]">
          <thead>
            <tr>
              <th className={cell} />
              <th className={`${cell} text-left`}>Name:</th>
              <th className={`${cell} text-left`}>Designation</th>
              <th className={`${cell} text-left`}>Sign</th>
              <th className={`${cell} text-left`}>Date</th>
            </tr>
          </thead>
          <tbody>
            {signers.map(([label, s]) => (
              <tr key={label}>
                <td className={`${cell} py-3 font-bold`}>{label}</td>
                <td className={`${cell} py-3`}>{s?.name || ""}</td>
                <td className={`${cell} py-3`}>{s?.designation || ""}</td>
                <td className={`${cell} py-3 border-b border-black`} style={{ width: "18%" }} />
                <td className={`${cell} py-3`}>{d(s?.date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DocumentPage>
    </div>
  );
}
