"use client";

/** The Manual 4.22 threshold table for the Head Office and the field offices. */
import { LoadingSpinner } from "@/components/Loading";
import { ProcurementBand, naira, useProcurementThresholds } from "@/features/procurement/controllers/complianceController";
import { bandCommittee, bandResponsePeriod } from "./ProcurementBandPanel";
import { SectionCard } from "./ComplianceUi";

function Table({ bands }: { bands: ProcurementBand[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
          <tr>
            <th className="px-3 py-2">Value</th>
            <th className="px-3 py-2">Method</th>
            <th className="px-3 py-2">Min. quotations</th>
            <th className="px-3 py-2">Committee</th>
            <th className="px-3 py-2">Response period</th>
            <th className="px-3 py-2">Also needed</th>
          </tr>
        </thead>
        <tbody>
          {bands.map((b) => (
            <tr key={b.label} className="border-t border-gray-100 align-top">
              <td className="px-3 py-2 font-medium">{b.amount_label}</td>
              <td className="px-3 py-2">{b.method_label}</td>
              <td className="px-3 py-2">{b.method === "REFER_TO_HEAD_OFFICE" ? "-" : b.min_quotations}</td>
              <td className="px-3 py-2">{b.method === "REFER_TO_HEAD_OFFICE" ? "-" : bandCommittee(b)}</td>
              <td className="px-3 py-2">{bandResponsePeriod(b)}</td>
              <td className="px-3 py-2 text-xs text-gray-600">
                {[b.cba_required && "CBA", b.nda_required && "NDA / conflict declarations", b.minutes_required && "minutes", b.technical_and_financial_evaluation && "technical and financial evaluation", "due diligence"]
                  .filter(Boolean)
                  .join(", ")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ThresholdTable() {
  const { data, isLoading, error } = useProcurementThresholds({});
  return (
    <div className="space-y-5 p-1">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Procurement thresholds</h1>
        <p className="text-sm text-gray-500">
          {data?.manual || "AHNi Shared Services Policies and Procedures Manual v1.8, section 4.22"}. The value is the aggregate value of the
          purchase request; the procuring office decides which table applies. Where a donor&apos;s rules are stricter, the donor&apos;s rules
          apply.
        </p>
      </div>
      {isLoading ? (
        <LoadingSpinner />
      ) : error ? (
        <p className="text-sm text-red-700">{(error as Error).message}</p>
      ) : data ? (
        <>
          <SectionCard title="Head Office">
            <Table bands={data.head_office} />
          </SectionCard>
          <SectionCard title="Field (state) offices" subtitle={`Above ${naira(data.field_referral_limit, 0)} a field office refers the purchase to the Head Office procurement unit.`}>
            <Table bands={data.field_office} />
          </SectionCard>
        </>
      ) : null}
    </div>
  );
}
