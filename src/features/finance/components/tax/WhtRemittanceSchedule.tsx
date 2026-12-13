"use client";

// AHNi's withholding tax remittance schedule, laid out as its own template (Finance Templates: Withholding
// Tax (WHT) Remittance Template): AHNi's TIN and RC number, the transaction date and amount and the project,
// then one line per deduction with the beneficiary's TIN, the tax office, contract and tax details.
import { useParams, useRouter } from "next/navigation";
import { LoadingSpinner } from "@/components/Loading";
import { useApiGet } from "@/lib/apiResource";
import { DocumentPage, DocumentToolbar, docMoney } from "@/components/documents/DocumentShell";

type Line = {
  beneficiary_tin: string; beneficiary_name: string; state: string; project: string; invoice_no: string;
  contract_date: string | null; contract_type: string; value_of_contract: string; tax_applied: string; rate: string;
  tax_payable: string; remitted: string;
};

const d = (v?: string | null) => (v ? `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}` : "");
const pct = (v: string) => `${Number(v || 0)}%`;
const th = "border border-black px-1 py-1 text-left align-bottom font-bold";
const td = "border border-black px-1 py-0.5 align-top";
const tdr = "border border-black px-1 py-0.5 text-right align-top tabular-nums";

export default function WhtRemittanceSchedule() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const q = useApiGet<any>(`finance/tax-remittances/${id}/schedule/`, {}, !!id);
  if (q.isLoading) return <div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>;
  const s = q.data;
  if (!s) return <div className="p-8 text-red-600">This remittance could not be loaded.</div>;
  const lines: Line[] = s.lines || [];

  const head: [string, string][] = [
    ["Tax Payer TIN", s.tax_payer_tin],
    ["Tax Payer RC", s.tax_payer_rc],
    ["Transaction Date", d(s.transaction_date)],
    ["Transaction Amount", docMoney(s.transaction_amount)],
    ["Project  Name", s.project_name],
  ];
  return (
    <div className="bg-gray-50 py-6">
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} onDownload={() => window.print()} downloadLabel="Save as PDF" />
      <DocumentPage wide>
        <div className="text-center text-[16px] font-bold">{s.organisation}</div>
        <table className="mt-3 text-[13px]">
          <tbody>
            {head.map(([k, v]) => (
              <tr key={k}>
                <td className="py-0.5 pr-6 font-bold">{k}</td>
                <td className="py-0.5">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 text-center font-bold">WITHHOLDING TAX</div>
        <table className="mt-2 w-full border-collapse text-[12px]">
          <thead>
            <tr>
              {["BENEFICIARY TIN", "BENEFICIARY NAMES", "STATE/LOCATION", "PROJECT", "INVOICE NO", "CONTRACT DATE", "CONTRACT TYPE"].map((h) => (
                <th key={h} className={th}>{h}</th>
              ))}
              {["VALUE OF CONTRACT"].map((h) => <th key={h} className={`${th} text-right`}>{h}</th>)}
              <th className={th}>TAX APPLIED</th>
              <th className={`${th} text-right`}>% RATE</th>
              <th className={`${th} text-right`}>TAX PAYABLE</th>
              <th className={th}>PERIOD COVERED</th>
              <th className={`${th} text-right`}>REMITTANCE STATUS</th>
            </tr>
          </thead>
          <tbody>
            {lines.length === 0 ? (
              <tr><td colSpan={13} className={`${td} text-center`}>No deductions on this remittance.</td></tr>
            ) : lines.map((l, i) => (
              <tr key={i} className="doc-keep">
                <td className={td}>{l.beneficiary_tin}</td>
                <td className={td}>{l.beneficiary_name}</td>
                <td className={td}>{l.state}</td>
                <td className={td}>{l.project}</td>
                <td className={td}>{l.invoice_no || "n/a"}</td>
                <td className={td}>{d(l.contract_date)}</td>
                <td className={td}>{l.contract_type}</td>
                <td className={tdr}>{docMoney(l.value_of_contract)}</td>
                <td className={td}>{l.tax_applied}</td>
                <td className={tdr}>{pct(l.rate)}</td>
                <td className={tdr}>{docMoney(l.tax_payable)}</td>
                <td className={td}>{d(s.period_covered)}</td>
                <td className={tdr}>{Number(l.remitted) ? docMoney(l.remitted) : "Not yet remitted"}</td>
              </tr>
            ))}
            <tr className="doc-keep font-bold">
              <td className={td} colSpan={7} />
              <td className={tdr}>{docMoney(s.total_value)}</td>
              <td className={td} colSpan={2} />
              <td className={tdr}>{docMoney(s.total_tax)}</td>
              <td className={td} />
              <td className={tdr}>{docMoney(s.total_remitted)}</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-3 text-[12px]">
          {s.tax_authority} · {s.remittance_number} · {d(s.period_from)} to {d(s.period_to)} · {s.status}
        </p>
      </DocumentPage>
    </div>
  );
}
