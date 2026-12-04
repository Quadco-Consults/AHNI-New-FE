"use client";

/** AHNi Fuel Check Report: view, print or save as PDF. */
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
import { CHECK_KINDS, fuelChecks } from "@/features/admin/controllers/fuelControlController";
import { summaryTotals } from "./VehicleSummaryTable";

export default function FuelCheckDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data: c, isLoading, error } = fuelChecks.useOne(id);
  const vehicles = c?.summary?.vehicles || [];
  const t = summaryTotals(vehicles);
  const diff = c?.coupon_difference;

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} printLabel="Print or save as PDF" />
      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !c ? (
        <p className="text-center text-sm text-gray-600">This fuel check could not be loaded.</p>
      ) : (
        <DocumentPage wide>
          <DocumentHeader
            title="Fuel Check Report"
            subtitle={CHECK_KINDS.find((k) => k.value === c.kind)?.label}
            reference={`FCK/${c.id.slice(0, 8).toUpperCase()}`}
            date={c.created_datetime}
          />
          <DocSection title="Check">
            <DocFields
              rows={[
                ["Period", `${docDate(c.period_start)} to ${docDate(c.period_end)}`],
                ["Office", c.location_name || "All offices"],
                ["Checked by", c.checked_by_name],
                ["Date of check", docDate(c.created_datetime)],
              ]}
            />
          </DocSection>
          <DocSection title="Fuel coupons">
            <DocFields
              rows={[
                ["Unused coupons counted", c.coupons_counted ?? "Not counted"],
                ["Unused coupons in the register", c.coupons_expected ?? ""],
                ["Difference", diff === null || diff === undefined ? "" : diff === 0 ? "None" : diff > 0 ? `+${diff}` : String(diff)],
              ]}
            />
          </DocSection>
          <DocSection title="Fuel use per vehicle">
            {vehicles.length === 0 ? (
              <p>No fill-ups in the period.</p>
            ) : (
              <table className={docTable}>
                <thead>
                  <tr>
                    <th className={docTh}>S/N</th>
                    <th className={docTh}>Vehicle</th>
                    <th className={docTh}>Plate</th>
                    <th className={docThRight}>Fill-ups</th>
                    <th className={docThRight}>Litres</th>
                    <th className={docThRight}>Value (NGN)</th>
                    <th className={docThRight}>Km driven</th>
                    <th className={docThRight}>Km/L</th>
                    <th className={docTh}>Flags</th>
                  </tr>
                </thead>
                <tbody>
                  {vehicles.map((v, i) => (
                    <tr key={i}>
                      <td className={docTd}>{i + 1}</td>
                      <td className={docTd}>{v.vehicle}</td>
                      <td className={docTd}>{v.plate_number || ""}</td>
                      <td className={docTdRight}>{v.fill_ups}</td>
                      <td className={docTdRight}>{docNumber(v.litres)}</td>
                      <td className={docTdRight}>{docMoney(v.value)}</td>
                      <td className={docTdRight}>{docNumber(v.km)}</td>
                      <td className={docTdRight}>{v.km_per_litre ?? ""}</td>
                      <td className={`${docTd} text-[12px]`}>{(v.flags || []).join("; ")}</td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td className={docTd} colSpan={3}>
                      Total
                    </td>
                    <td className={docTdRight}>{t.fills}</td>
                    <td className={docTdRight}>{docNumber(t.litres)}</td>
                    <td className={docTdRight}>{docMoney(t.value)}</td>
                    <td className={docTdRight}>{docNumber(t.km)}</td>
                    <td className={docTdRight}>{t.kmPerLitre ? t.kmPerLitre.toFixed(1) : ""}</td>
                    <td className={docTd}>{t.flags || ""}</td>
                  </tr>
                </tbody>
              </table>
            )}
          </DocSection>
          <DocTextBlock label="Findings">{c.findings}</DocTextBlock>
          <DocTextBlock label="Actions">{c.actions}</DocTextBlock>
          <SignatureBlock
            columns={2}
            signatories={[
              { label: "Checked by", name: c.checked_by_name, date: c.created_datetime, done: true, doneText: "Recorded in AHNi ERP" },
              { label: "Reviewed by (Head of Admin / Director of Finance)", done: false },
            ]}
          />
          <DocumentFooter note="Km driven is between the first and last odometer readings of the period; km per litre is km driven over litres bought." />
        </DocumentPage>
      )}
    </div>
  );
}
