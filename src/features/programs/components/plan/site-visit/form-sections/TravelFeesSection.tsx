"use client";

import React from "react";
import { useFormContext } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircleIcon, DollarSignIcon, InfoIcon } from "lucide-react";
import { useGetAllTravelRatesManager } from "@/features/modules/controllers/config/travelRateController";

import { TSiteVisitApplicationFormValues } from "@/features/programs/types/site-visit";

/**
 * Travel allowance estimate. Same rule the server applies when the request is saved
 * (modules/programs/trip_costs.py):
 *   per person = lodging rate x nights + per diem    (nights = end - start, days = nights + 1)
 *   per diem = rate for each full day, 75% on the travel days at either end (AHNi Per Diem Guide)
 * The rate table has two daily figures per state: lodging and M&IE. This screen used to add M&IE
 * twice, cost one day only, and leave out the requester; its override boxes were never saved.
 */
const naira = (n: number) => `₦${Math.round(n || 0).toLocaleString()}`;
const normState = (s?: string | null) =>
  (s || "").toLowerCase().replace(/\bstate\b/g, "").replace(/[^a-z]/g, "");

const toDate = (v: any): Date | null => {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  return isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const TravelFeesSection: React.FC = () => {
  const { setValue, watch } = useFormContext<TSiteVisitApplicationFormValues>();

  const location = watch("location");
  const state = watch("state");
  const teamMembers = (watch("team_members") || []) as any[];
  const startDate = watch("start_date");
  const advanceRequested = watch("advance_requested" as any);
  const advancePct = watch("advance_percentage" as any) ?? 80;
  const endDate = watch("end_date");

  const { data: travelRatesData, isLoading } = useGetAllTravelRatesManager({ page: 1, size: 100 });
  const travelRates: any[] = (travelRatesData as any)?.data?.results || (travelRatesData as any)?.results || [];

  const rate = React.useMemo(() => {
    const want = normState(state || location);
    if (!want) return null;
    return travelRates.find((r: any) => {
      const have = normState(r.state_name || r.state || r.location);
      return have && (have === want || have.includes(want) || want.includes(have));
    }) || null;
  }, [travelRates, state, location]);

  const lodging = Number(rate?.lodging_rate ?? rate?.accommodation_rate ?? 0);
  const mie = Number(rate?.mie_rate ?? rate?.meal_allowance ?? 0);

  const start = toDate(startDate);
  const end = toDate(endDate);
  const nights = start && end ? Math.max(Math.round((end.getTime() - start.getTime()) / 86400000), 0) : 0;
  const days = nights + 1;

  // The requester is added to the team by the server when not already listed
  const requesterId = React.useMemo(() => {
    try { return JSON.parse(localStorage.getItem("user") || "{}")?.id; } catch { return undefined; }
  }, []);
  const requesterListed = teamMembers.some((m: any) => String(m.user) === String(requesterId));
  const teamSize = teamMembers.length + (requesterListed ? 0 : 1);

  // AHNi Per Diem Guide: the first and last day are travel days at 75% (a same-day trip is one)
  const travelDays = days <= 0 ? 0 : days === 1 ? 1 : 2;
  const fullDays = Math.max(days - travelDays, 0);
  const perDiem = mie * fullDays + mie * 0.75 * travelDays;
  const perPerson = lodging * nights + perDiem;
  const total = perPerson * teamSize;

  React.useEffect(() => {
    if (!rate) return;
    setValue("travel_fees", {
      lodging_per_night: lodging,
      meal_allowance_per_day: mie,
      interstate_cost: 0,
      airport_taxi: 0,
      car_hire: 0,
      total_per_person: perPerson,
      team_size: teamSize,
      number_of_nights: nights,
      total_cost: total,
      location: state || location || "",
    } as any);
  }, [rate, lodging, mie, perPerson, teamSize, nights, total]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSignIcon className="h-5 w-5 text-yellow-600" />
          Travel Allowance
        </CardTitle>
        <p className="text-sm text-gray-600">
          Worked out from the destination state&apos;s travel rate: lodging for each night, and the per diem for each day, with 75% on the first and last (travel) days.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <p className="text-sm text-gray-600">Loading travel rates...</p>
        ) : !rate ? (
          <Alert className="border-yellow-200 bg-yellow-50">
            <AlertCircleIcon className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800">
              No travel rate is set up for &quot;{state || location || "this destination"}&quot;. Ask the administrator to add one.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: `Lodging (${rate.state_name || "rate"})`, value: `${naira(lodging)} / night` },
                { label: "Per diem", value: `${naira(mie)} / full day, ${naira(mie * 0.75)} / travel day` },
                { label: "Trip length", value: start && end ? `${days} day${days === 1 ? "" : "s"}, ${nights} night${nights === 1 ? "" : "s"}` : "Pick the dates" },
                { label: "Travellers", value: `${teamSize}${requesterListed ? "" : " (incl. you)"}` },
              ].map((t) => (
                <div key={t.label} className="rounded-lg border border-gray-200 p-3">
                  <p className="text-xs text-gray-600">{t.label}</p>
                  <p className="font-semibold">{t.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-gray-200 p-4 text-sm space-y-1">
              <div className="flex justify-between"><span>Lodging per person ({naira(lodging)} × {nights})</span><span>{naira(lodging * nights)}</span></div>
              <div className="flex justify-between"><span>Per diem per person ({fullDays} full × {naira(mie)} + {travelDays} travel × {naira(mie * 0.75)})</span><span>{naira(perDiem)}</span></div>
              <div className="flex justify-between border-t pt-2 font-medium"><span>Per person</span><span>{naira(perPerson)}</span></div>
              <div className="flex justify-between text-base font-semibold"><span>Total for {teamSize} traveller{teamSize === 1 ? "" : "s"}</span><span>{naira(total)}</span></div>
            </div>

            <p className="text-xs text-gray-600 flex items-start gap-1">
              <InfoIcon className="h-3.5 w-3.5 mt-0.5 shrink-0" />
              Each traveller&apos;s allowance is saved with the request. To change one person&apos;s amounts, edit them on the Team tab.
            </p>

            {/* AHNi's EA form: "Travel Advance? Yes / No / %" (AHNi's EAs advance 80%) */}
            <div className="rounded-lg border border-gray-200 p-4 space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={!!advanceRequested}
                  onChange={(e) => setValue("advance_requested" as any, e.target.checked, { shouldDirty: true })}
                />
                I need a travel advance
              </label>
              {advanceRequested && (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span>Advance</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className="w-20 rounded-md border px-2 py-1"
                    value={advancePct}
                    onChange={(e) => setValue("advance_percentage" as any, Number(e.target.value), { shouldDirty: true })}
                  />
                  <span>% of the allowance: about <b>{naira((total * Number(advancePct || 0)) / 100)}</b>. Finance pays it once the expense authorization is approved.</span>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default TravelFeesSection;
