"use client";

/**
 * The Manual 4.22 band a purchase falls in: method, minimum quotations, committee size and
 * response period. Shown on the solicitation form and the purchase request / CBA screens.
 */
import { Scale } from "lucide-react";
import { LoadingSpinner } from "@/components/Loading";
import { Badge } from "@/components/ui/badge";
import {
  ProcurementBand,
  naira,
  useProcurementThresholds,
} from "@/features/procurement/controllers/complianceController";

const TENDER_LABELS: Record<string, string> = {
  "CLOSED SOURCE": "Closed source (invited suppliers)",
  "LIMITED SOLICITATION": "Limited solicitation",
  "OPENED SOURCE": "Opened source (all approved suppliers in the categories)",
  "NATIONAL OPEN TENDER": "National open tender",
};

export function bandResponsePeriod(band: ProcurementBand) {
  if (band.method === "NATIONAL_OPEN_TENDER" || band.advert_min_days) {
    return `Advertised in at least one national daily for ${band.advert_min_days || 14} to ${band.advert_max_days || 30} days (Manual 4.5.1, 4.22)`;
  }
  if (band.method === "REFER_TO_HEAD_OFFICE") return "Run by the Head Office procurement unit";
  return `At least ${band.response_working_days} working day${band.response_working_days === 1 ? "" : "s"}, counting the solicitation and closing dates when they are working days`;
}

export function bandCommittee(band: ProcurementBand) {
  if (band.committee_sizes?.length) return `${band.committee_sizes.join(" or ")} members`;
  if (band.committee_min) return `At least ${band.committee_min} members`;
  return "No procurement committee required";
}

export function BandDetails({ band, compact = false }: { band: ProcurementBand; compact?: boolean }) {
  const refer = band.method === "REFER_TO_HEAD_OFFICE";
  const rows: [string, React.ReactNode][] = [
    ["Purchase value", band.amount ? naira(band.amount) : band.amount_label],
    ["Office", band.office === "HQ" ? "Head Office thresholds" : "Field office thresholds"],
    ["Band", band.amount_label],
    ["Method", band.method_label],
    ["Minimum quotations", refer ? "-" : String(band.min_quotations)],
    ["Procurement committee", refer ? "-" : bandCommittee(band)],
    ["Response period", bandResponsePeriod(band)],
  ];
  const needs = [
    band.cba_required && "Competitive bid analysis (CBA)",
    band.nda_required && "Non-disclosure / conflict-of-interest declarations",
    band.minutes_required && "Signed committee minutes",
    band.technical_and_financial_evaluation && "Technical and financial evaluation",
    band.due_diligence_required && "Supplier due diligence (debarment, OFAC, SAM)",
  ].filter(Boolean) as string[];
  return (
    <div className="space-y-3">
      <dl className={compact ? "grid grid-cols-1 gap-y-1 text-sm" : "grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm xl:grid-cols-2"}>
        {rows.map(([k, v]) => (
          <div key={k} className="flex min-w-0 gap-3">
            <dt className={`${compact ? "w-40" : "w-44"} shrink-0 text-gray-500`}>{k}</dt>
            <dd className="font-medium text-gray-900">{v}</dd>
          </div>
        ))}
      </dl>
      {!refer && band.allowed_tender_types?.length > 0 && (
        <div className="text-sm">
          <span className="text-gray-500">Tender types allowed: </span>
          {band.allowed_tender_types.map((t) => TENDER_LABELS[t] || t).join("; ")}.
          <span className="text-gray-500"> Single source needs an MD-approved justification (Manual 4.5.4, 4.5.5).</span>
        </div>
      )}
      {needs.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {needs.map((n) => (
            <Badge key={n} variant="info" className="font-normal">
              {n}
            </Badge>
          ))}
        </div>
      )}
      {refer && (
        <p className="rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
          Field offices refer purchases above N1,814,000 to the Head Office procurement unit (Manual 4.22). Set the
          procuring office to the Head Office.
        </p>
      )}
      {band.has_approved_exception && (
        <p className="rounded-md border border-green-200 bg-green-50 p-2 text-xs text-green-900">
          An MD-approved justification (single / sole source, note to file or emergency) applies: the band rules
          above are set aside for this purchase.
        </p>
      )}
    </div>
  );
}

export default function ProcurementBandPanel({
  purchaseRequestId,
  amount,
  location,
  band: givenBand,
  title = "Procurement band (Manual 4.22)",
  className,
}: {
  purchaseRequestId?: string | null;
  amount?: number | string | null;
  location?: string | null;
  band?: ProcurementBand | null;
  title?: string;
  className?: string;
}) {
  // A procuring office other than the request's location changes the band: ask by amount + office
  const byAmount = amount !== undefined && amount !== null && amount !== "";
  const { data, isLoading, error } = useProcurementThresholds(
    byAmount ? { amount, location } : { purchase_request: purchaseRequestId },
    !givenBand && (byAmount || !!purchaseRequestId)
  );
  const band = givenBand || data?.band;
  if (!givenBand && !byAmount && !purchaseRequestId) return null;
  return (
    <div className={`rounded-lg border border-indigo-200 bg-indigo-50/60 p-4 ${className || ""}`}>
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-900">
        <Scale size={16} />
        {title}
      </div>
      {isLoading && !givenBand ? (
        <LoadingSpinner />
      ) : error ? (
        <p className="text-sm text-red-700">The procurement band could not be loaded: {(error as Error).message}</p>
      ) : band ? (
        <BandDetails band={{ ...band, has_approved_exception: band.has_approved_exception ?? data?.has_approved_exception }} />
      ) : (
        <p className="text-sm text-gray-600">No band: select a purchase request.</p>
      )}
    </div>
  );
}
