"use client";

/**
 * The fields of a solicitation the procurement manual checks when it is published (Manual 4.22,
 * 4.5, 4.7, 4.9.2): procuring office, opening and closing dates, and the band panel. Used inside
 * the RFQ and RFP forms (react-hook-form context; fields procuring_office, opening_date,
 * closing_date).
 */
import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useFormContext, useWatch } from "react-hook-form";
import { useGetPurchaseRequestById } from "@/features/procurement/controllers/purchaseRequestController";
import {
  FIELD_REFERRAL_LIMIT,
  LocationOption,
  isHeadOffice,
  naira,
  useProcurementLocations,
  useProcurementThresholds,
} from "@/features/procurement/controllers/complianceController";
import ProcurementBandPanel from "../ProcurementBandPanel";
import { Field, InfoNote, inputClass } from "../ComplianceUi";

// A date as YYYY-MM-DD in local time (toISOString() is UTC: in Nigeria, UTC+1, local midnight is the
// previous day in UTC, so dates came out a day early - the RFQ hint said 14 Dec when 15 Dec was needed).
const localIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The earliest closing date giving `days` working days counted from the opening date
 * (inclusive, weekends excluded; public holidays not known here, so the backend may ask for more). */
export function earliestClosing(opening: string, days: number): string | null {
  if (!opening || !days) return null;
  const d = new Date(`${opening}T00:00:00`);
  if (isNaN(d.getTime())) return null;
  let count = 0;
  for (let i = 0; i < 400; i++) {
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) count++;
    if (count >= days) return localIso(d);
    d.setDate(d.getDate() + 1);
  }
  return null;
}

export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return localIso(d);
};

const fmt = (iso?: string | null) =>
  iso ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" }) : "";

/** Choose the procuring office the manual expects for a purchase request, with the reason. */
export function defaultProcuringOffice(prLocationId: string | null | undefined, amount: number, locations: LocationOption[]) {
  const prLoc = locations.find((l) => l.id === prLocationId) || null;
  const hq = locations.find((l) => l.location_type === "HQ") || null;
  if (prLoc && !isHeadOffice(prLoc) && amount > FIELD_REFERRAL_LIMIT && hq) {
    return {
      id: hq.id,
      reason: `${prLoc.name} is a field office and this purchase (${naira(amount)}) is above the field office limit of ${naira(FIELD_REFERRAL_LIMIT, 0)}, so the Head Office procurement unit runs it (Manual 4.22).`,
    };
  }
  if (prLoc) {
    return { id: prLoc.id, reason: `The office of the purchase request (${prLoc.name}) runs the procurement.` };
  }
  return { id: hq?.id || "", reason: "The purchase request has no location; it is procured by the Head Office." };
}

export default function SolicitationPolicyFields({
  purchaseRequestId,
  tenderType,
  showDates = true,
  amountOverride,
  locationName,
}: {
  purchaseRequestId?: string | null;
  tenderType?: string | null;
  showDates?: boolean;
  /** an RFP from a memo: its estimated contract value and the memo's office stand in for the purchase request */
  amountOverride?: number | null;
  locationName?: string | null;
}) {
  const form = useFormContext();
  const procuringOffice = useWatch({ control: form.control, name: "procuring_office" }) as string | undefined;
  const openingDate = useWatch({ control: form.control, name: "opening_date" }) as string | undefined;
  const closingDate = useWatch({ control: form.control, name: "closing_date" }) as string | undefined;
  const { data: locations = [] } = useProcurementLocations();
  const { data: prData } = useGetPurchaseRequestById(purchaseRequestId as string, !!purchaseRequestId);
  const pr: any = (prData as any)?.data;
  const amount = Number(pr?.total_cost || amountOverride || 0);
  const prLocation = pr
    ? (typeof pr?.location === "object" ? pr?.location?.id : pr?.location)
    : (locations.find((l: any) => l.name === locationName) as any)?.id;
  const basis = purchaseRequestId || (amountOverride ? `memo:${locationName}:${amountOverride}` : null);
  const suggestion = useMemo(
    () => ((pr || (amountOverride && prLocation)) && locations.length ? defaultProcuringOffice(prLocation, amount, locations) : null),
    [pr, prLocation, amount, locations, amountOverride]
  );
  const appliedFor = useRef<string | null>(null);

  // default the procuring office once per purchase request (the user can change it)
  useEffect(() => {
    if (!suggestion || !basis) return;
    if (appliedFor.current === basis) return;
    appliedFor.current = basis;
    form.setValue("procuring_office", suggestion.id, { shouldDirty: true });
  }, [suggestion, basis, form]);

  const { data: thresholds } = useProcurementThresholds(
    { amount: amount || undefined, location: procuringOffice || undefined },
    !!basis && amount > 0
  );
  const band = thresholds?.band;
  const office = locations.find((l) => l.id === procuringOffice);
  const openTender = String(tenderType || "").toUpperCase() === "NATIONAL OPEN TENDER";
  const singleSource = String(tenderType || "").toUpperCase() === "SINGLE SOURCE";

  let periodHelp: string | null = null;
  let periodWarning: string | null = null;
  const opening = openingDate || localIso(new Date());
  const closingDay = closingDate ? String(closingDate).slice(0, 10) : "";
  if (openTender || band?.method === "NATIONAL_OPEN_TENDER") {
    const min = addDays(opening, band?.advert_min_days || 14);
    const max = addDays(opening, band?.advert_max_days || 30);
    periodHelp = `National open tender: the advert runs 14 to 30 days, so close between ${fmt(min)} and ${fmt(max)} (Manual 4.5.1, 4.22; 7 days for an approved emergency, 4.24).`;
    if (closingDay && (closingDay < min || closingDay > max)) periodWarning = `The closing date is outside ${fmt(min)} to ${fmt(max)}.`;
  } else if (band && band.response_working_days > 0) {
    const earliest = earliestClosing(opening, band.response_working_days);
    periodHelp = `Suppliers get at least ${band.response_working_days} working day${band.response_working_days === 1 ? "" : "s"} to respond in this band; counting from ${fmt(opening)}, close on ${fmt(earliest)} or later (public holidays add days) (Manual 4.22).`;
    if (closingDay && earliest && closingDay < earliest) periodWarning = `The closing date gives suppliers fewer than ${band.response_working_days} working days.`;
  }

  return (
    <div className="space-y-4 rounded-lg border border-gray-200 bg-gray-50/60 p-4">
      <h4 className="text-sm font-semibold text-gray-900">Procurement rules for this solicitation</h4>
      <div className="grid gap-5 md:grid-cols-2">
        <Field
          label="Procuring office"
          help={
            suggestion
              ? `${suggestion.reason} The office decides which threshold table applies (Head Office or field office).`
              : "The office that runs this procurement; it decides which threshold table applies (Manual 4.22). Defaults to the purchase request's location."
          }
        >
          <select className={inputClass} {...form.register("procuring_office")}>
            <option value="">The purchase request&apos;s location</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
                {l.location_type === "HQ" ? " (Head Office)" : " (field office)"}
              </option>
            ))}
          </select>
        </Field>
        {office && !isHeadOffice(office) && amount > FIELD_REFERRAL_LIMIT && (
          <InfoNote className="self-end border-amber-200 bg-amber-50 text-amber-900">
            {office.name} is a field office: above {naira(FIELD_REFERRAL_LIMIT, 0)} the purchase must be referred to the Head Office
            procurement unit (Manual 4.22). Publishing will be refused unless the procuring office is the Head Office.
          </InfoNote>
        )}
      </div>

      {showDates && (
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Opening date" help="When the solicitation is issued to suppliers. Defaults to today.">
            <input type="date" className={inputClass} {...form.register("opening_date")} />
          </Field>
          <Field label="Closing date and time" required help={periodHelp || "The manual sets a minimum response period for the amount (Manual 4.22)."} error={periodWarning}>
            <input type="datetime-local" className={inputClass} {...form.register("closing_date")} />
          </Field>
        </div>
      )}

      {singleSource && (
        <InfoNote className="border-amber-200 bg-amber-50 text-amber-900">
          A single source solicitation needs a single or sole source justification approved by the Managing Director before it
          is issued (Manual 4.5.4, 4.5.5).{" "}
          <Link
            className="underline"
            href={`/dashboard/procurement/compliance/justifications/create?type=SINGLE_SOURCE${purchaseRequestId ? `&purchase_request=${purchaseRequestId}` : ""}`}
            target="_blank"
          >
            Record the justification
          </Link>
          .
        </InfoNote>
      )}

      {basis && amount > 0 ? (
        <ProcurementBandPanel amount={amount} location={procuringOffice || prLocation || null} />
      ) : purchaseRequestId ? (
        <ProcurementBandPanel purchaseRequestId={purchaseRequestId} />
      ) : (
        <p className="text-xs text-gray-500">Select the purchase request (or, for an RFP, the approved memo and the estimated value) to see the procurement band (Manual 4.22).</p>
      )}
    </div>
  );
}
