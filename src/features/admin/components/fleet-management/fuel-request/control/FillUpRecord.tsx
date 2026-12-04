"use client";

/** Record a fill-up against a fuel request with a coupon issued: litres (decimals), price per litre,
 * amount = litres x price, odometer and date. The server refuses what can't be right and flags what
 * needs a look. */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf } from "@/lib/apiResource";
import {
  Field,
  InfoNote,
  KV,
  OkNote,
  PageHeader,
  ReasonButton,
  SectionCard,
  ServerProblems,
  fmtDate,
  inputClass,
  money,
  qty,
  today,
} from "@/components/workflow/RecordUi";
import {
  FillUpCreated,
  fillUps,
  fuelRequests,
  litres,
  useAgreedPrice,
  useFcoOptions,
  useLastOdometer,
  useStationOptions,
  useVehicleOptions,
} from "@/features/admin/controllers/fuelControlController";
import { FlagList } from "./FuelRequestDetail";

const round2 = (n: number) => Math.round(n * 100) / 100;

export default function FillUpRecord() {
  const params = useSearchParams();
  const [requestId, setRequestId] = useState(params?.get("request") || "");
  const { data: open = [], isLoading: loadingOpen } = fuelRequests.useList({ status: "COUPON_ISSUED" });
  const { data: req } = fuelRequests.useOne(requestId || null);
  const { data: vehicles } = useVehicleOptions();
  const { data: stations } = useStationOptions();
  const { data: fcos } = useFcoOptions();
  const save = fillUps.useSave();

  const [qtyL, setQtyL] = useState("");
  const [price, setPrice] = useState("");
  const [odometer, setOdometer] = useState("");
  const [date, setDate] = useState(today());
  const [vendor, setVendor] = useState("");
  const [fco, setFco] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [saved, setSaved] = useState<FillUpCreated | null>(null);

  useEffect(() => {
    if (req?.vendor) setVendor(req.vendor);
    if (req?.odometer_now && !odometer) setOdometer(String(req.odometer_now));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [req?.id]);

  const vehicle = vehicles.find((v) => v.id === req?.vehicle);
  const { last } = useLastOdometer(req?.vehicle || null);
  const agreed = useAgreedPrice(vendor || null);

  const L = Number(qtyL);
  const P = Number(price);
  const amount = qtyL !== "" && price !== "" && isFinite(L) && isFinite(P) ? round2(L * P) : null;
  const overTank = !!vehicle?.tank && qtyL !== "" && L > vehicle.tank;
  const overRequest = !!req && qtyL !== "" && L > Number(req.litres_requested);
  const overAgreed = agreed.price !== null && price !== "" && P > agreed.price;
  const odo = odometer === "" ? null : Number(odometer);
  const odoBelow = odo !== null && !!last && odo < last.odometer;
  const coupon = req?.coupon && req.coupon.status === "ISSUED" ? req.coupon : null;

  const choices = useMemo(() => {
    const list = [...open];
    if (req && !list.some((r) => r.id === req.id)) list.unshift(req);
    return list;
  }, [open, req]);

  const reason = !requestId
    ? "Choose the fuel request."
    : req && req.status !== "COUPON_ISSUED"
    ? `Fuel request ${req.request_number} is ${req.status === "FUELLED" ? "already fuelled" : "not at the coupon issued stage"}.`
    : req && !coupon
    ? "No coupon is issued for this request."
    : qtyL === "" || !(L > 0)
    ? "Enter the litres pumped."
    : overTank
    ? `${vehicle?.label} holds ${qty(vehicle?.tank)} litres. Even an empty tank can't take more.`
    : price === "" || !(P > 0)
    ? "Enter the price per litre."
    : overAgreed
    ? `The price is above the ${money(agreed.price)} per litre agreed with the station.`
    : odo === null || !Number.isInteger(odo) || odo < 0
    ? "Enter the odometer reading (whole kilometres)."
    : !date
    ? "Enter the date."
    : !vendor
    ? "Choose the filling station."
    : !fco && !req?.project
    ? "Choose the FCO to charge."
    : save.isPending
    ? "Saving..."
    : null;

  const onSubmit = async () => {
    if (!req || !coupon || amount === null) return;
    setProblems([]);
    try {
      const rec = await save.mutateAsync({
        payload: {
          fuel_request: req.id,
          coupon: coupon.id,
          asset: req.vehicle,
          assigned_driver: req.driver,
          project: req.project || null,
          vendor,
          fco: fco || undefined, // empty: the FCO of the vehicle's project
          quantity: qtyL,
          price_per_litre: price,
          amount: amount.toFixed(2),
          odometer: odo,
          date,
        },
      });
      setSaved(rec as FillUpCreated);
      toast.success("Fill-up recorded.");
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  if (saved) {
    return (
      <div className="space-y-5 p-4 md:p-6">
        <PageHeader backHref={AdminRoutes.FUEL_REQUESTS} backLabel="All fuel requests" title="Fill-up recorded" />
        <OkNote>
          {litres(saved.quantity)} for {req?.vehicle_name} on coupon {saved.fuel_coupon || coupon?.serial_number}, {money(saved.amount, "NGN ")}. Fuel request{" "}
          {req?.request_number} is now fuelled. The fill-up waits for approval by someone other than you and the driver.
        </OkNote>
        <SectionCard title="Checks">
          <FlagList flags={saved.flags} />
        </SectionCard>
        <div className="flex flex-wrap gap-3">
          {saved.id && (
            <Link href={AdminRoutes.VIEW_FUEL_CONSUMPTION.replace(":id", saved.id)}>
              <Button>Open the fill-up</Button>
            </Link>
          )}
          {req && (
            <Link href={AdminRoutes.FUEL_REQUEST_DETAIL.replace(":id", req.id)}>
              <Button variant="outline">Back to the fuel request</Button>
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={AdminRoutes.FUEL_REQUESTS}
        backLabel="All fuel requests"
        title="Record a fill-up"
        subtitle="Record what was pumped against the fuel request and its coupon. Each coupon pays for one fill-up."
      />
      <ServerProblems problems={problems} title="The fill-up was not saved" onDismiss={() => setProblems([])} />

      <SectionCard title="Fuel request">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Fuel request" required help="Requests with a coupon issued and no fill-up yet.">
            <select className={inputClass} value={requestId} onChange={(e) => setRequestId(e.target.value)}>
              <option value="">{loadingOpen ? "Loading..." : choices.length ? "Choose the fuel request" : "No request is waiting for its fill-up"}</option>
              {choices.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.request_number}: {r.vehicle_name}, {litres(r.litres_requested)}
                  {r.coupon ? `, coupon ${r.coupon.serial_number}` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Coupon">
            <input className={inputClass} value={coupon?.serial_number || ""} readOnly placeholder="Filled from the request" />
          </Field>
        </div>
        {!loadingOpen && choices.length === 0 && (
          <InfoNote className="mt-4">
            A fill-up is recorded against an approved fuel request with a coupon issued.{" "}
            <Link className="underline" href={AdminRoutes.FUEL_REQUEST_CREATE}>
              Request fuel
            </Link>{" "}
            first.
          </InfoNote>
        )}
        {req && (
          <dl className="mt-4 grid gap-4 border-t border-gray-100 pt-4 text-sm md:grid-cols-4">
            <KV k="Vehicle" v={req.vehicle_name} />
            <KV k="Tank capacity" v={vehicle?.tank ? `${qty(vehicle.tank)} litres` : "Not recorded"} />
            <KV k="Driver" v={req.driver_name} />
            <KV k="Litres requested" v={litres(req.litres_requested)} />
            <KV k="Project" v={req.project_name || "-"} />
            <KV k="Station on the request" v={req.vendor_name || "Any station"} />
            <div className="md:col-span-2">
              <KV k="Purpose" v={req.purpose} />
            </div>
          </dl>
        )}
      </SectionCard>

      <SectionCard title="What was pumped">
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Litres pumped" required help={vehicle?.tank ? `At most ${qty(vehicle.tank)} litres.` : "Decimals allowed, e.g. 42.75"}>
            <input type="number" min={0} step="0.01" className={inputClass} value={qtyL} onChange={(e) => setQtyL(e.target.value)} />
            {overTank && (
              <p className="text-xs text-red-700">
                More than the tank holds ({qty(vehicle?.tank)} litres). Even an empty tank can't take that much.
              </p>
            )}
            {!overTank && overRequest && <p className="text-xs text-amber-700">More than the {litres(req?.litres_requested)} requested: it will be flagged.</p>}
          </Field>
          <Field
            label="Price per litre (NGN)"
            required
            help={
              agreed.price !== null
                ? `Agreed with the station: ${money(agreed.price)} per litre (${agreed.agreement}).`
                : vendor
                ? "No pump price agreed with this station."
                : undefined
            }
          >
            <input type="number" min={0} step="0.01" className={inputClass} value={price} onChange={(e) => setPrice(e.target.value)} />
            {overAgreed && <p className="text-xs text-red-700">Above the {money(agreed.price)} agreed with the station.</p>}
          </Field>
          <Field label="Amount (NGN)" help="Litres x price per litre.">
            <input className={`${inputClass} bg-gray-50`} value={amount === null ? "" : money(amount)} readOnly placeholder="Calculated" />
          </Field>
          <Field
            label="Odometer (km)"
            required
            help={last ? `Last approved reading: ${qty(last.odometer)} km on ${fmtDate(last.date)}.` : "No approved fill-up recorded for this vehicle yet."}
          >
            <input type="number" min={0} step={1} className={inputClass} value={odometer} onChange={(e) => setOdometer(e.target.value)} />
            {odoBelow && <p className="text-xs text-red-700">Below the last reading ({qty(last?.odometer)} km).</p>}
            {!odoBelow && last && odo !== null && L > 0 && (
              <p className="text-xs text-gray-600">
                {qty(odo - last.odometer)} km since the last fill-up, {qty((odo - last.odometer) / L)} km per litre.
              </p>
            )}
          </Field>
          <Field label="Date" required>
            <input type="date" className={inputClass} value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Filling station" required>
            <select className={inputClass} value={vendor} onChange={(e) => setVendor(e.target.value)} disabled={!!req?.vendor}>
              <option value="">Choose the station</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {req?.vendor && <p className="text-xs text-gray-500">Set by the fuel request.</p>}
          </Field>
          <Field
            label="FCO"
            required={!req?.project}
            help={req?.project ? `Left blank, the FCO of ${req.project_name} (the vehicle's project) is used.` : "The FCO the fuel is charged to."}
          >
            <select className={inputClass} value={fco} onChange={(e) => setFco(e.target.value)}>
              <option value="">{req?.project ? "The project's FCO" : "Choose the FCO"}</option>
              {fcos.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </SectionCard>

      <div className="flex justify-end">
        <ReasonButton disabledReason={reason} onClick={onSubmit}>
          Record the fill-up
        </ReasonButton>
      </div>
    </div>
  );
}
