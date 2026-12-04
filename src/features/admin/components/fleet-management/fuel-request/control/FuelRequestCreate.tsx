"use client";

/** Raise a fuel request before fuelling: vehicle, driver, the approved trip if any, purpose, project,
 * filling station, litres needed (never more than the tank holds) and the odometer now. */
import { useEffect, useMemo, useState } from "react";
import { useFuelMe } from "../../fuel-control/FuelNav";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf } from "@/lib/apiResource";
import { useGetUserProfile } from "@/features/auth/controllers/userController";
import {
  Field,
  InfoNote,
  PageHeader,
  ReasonButton,
  SectionCard,
  ServerProblems,
  fmtDate,
  inputClass,
  qty,
} from "@/components/workflow/RecordUi";
import { useLocationOptions, useProjectOptions } from "@/features/admin/controllers/storesPolicyController";
import {
  fuelRequests,
  useDriverOptions,
  useLastOdometer,
  useStationOptions,
  useTripOptions,
  useVehicleOptions,
} from "@/features/admin/controllers/fuelControlController";

export default function FuelRequestCreate() {
  const router = useRouter();
  const save = fuelRequests.useSave();
  const { data: profile } = useGetUserProfile();
  const me: any = (profile as any)?.data ?? profile;
  const { data: vehicles, isLoading: loadingVehicles } = useVehicleOptions();
  const { data: drivers } = useDriverOptions();
  const { data: trips } = useTripOptions();
  const { data: projects } = useProjectOptions();
  const { data: locations } = useLocationOptions();
  const { data: stations } = useStationOptions();

  const [vehicle, setVehicle] = useState("");
  const [driver, setDriver] = useState("");
  const [trip, setTrip] = useState("");
  const [purpose, setPurpose] = useState("");
  const [project, setProject] = useState("");
  const [location, setLocation] = useState("");
  // a state office raises fuel for itself only (HQ for any office)
  const fuelMe = useFuelMe();
  const ownOffice = !fuelMe.sees_all_offices && fuelMe.office ? String(fuelMe.office.id) : null;
  useEffect(() => {
    if (ownOffice && location !== ownOffice) setLocation(ownOffice);
  }, [ownOffice, location]);
  const [vendor, setVendor] = useState("");
  const [litresNeeded, setLitresNeeded] = useState("");
  const [odometer, setOdometer] = useState("");
  const [problems, setProblems] = useState<string[]>([]);

  // the office defaults to the requester's own
  const myLocation = me?.location?.id || (typeof me?.location === "string" ? me.location : "");
  useEffect(() => {
    if (!location && myLocation) setLocation(String(myLocation));
  }, [myLocation, location]);

  const v = vehicles.find((x) => x.id === vehicle);
  const { last } = useLastOdometer(vehicle || null);
  const tripsForVehicle = useMemo(
    () => (vehicle ? trips.filter((t) => !t.vehicles.length || t.vehicles.includes(vehicle)) : trips),
    [trips, vehicle]
  );

  const L = Number(litresNeeded);
  const overTank = !!v?.tank && litresNeeded !== "" && L > v.tank;
  const odo = odometer === "" ? null : Number(odometer);
  const odoBelow = odo !== null && last && odo < last.odometer;

  const reason = !vehicle
    ? "Choose the vehicle."
    : !driver
    ? "Choose the driver."
    : !purpose.trim()
    ? "Say what the fuel is for."
    : !location
    ? "Choose the office."
    : litresNeeded === "" || !(L > 0)
    ? "Enter the litres needed."
    : overTank
    ? `${v?.label} holds ${qty(v?.tank)} litres. Even an empty tank can't take more.`
    : odo !== null && (!Number.isInteger(odo) || odo < 0)
    ? "The odometer is a whole number of kilometres."
    : save.isPending
    ? "Saving..."
    : null;

  const onSubmit = async () => {
    setProblems([]);
    try {
      const rec = await save.mutateAsync({
        payload: {
          vehicle,
          driver,
          vehicle_request: trip || null,
          purpose: purpose.trim(),
          project: v?.project || project || null,
          location,
          vendor: vendor || null,
          litres_requested: litresNeeded,
          odometer_now: odo,
        },
      });
      toast.success(`Fuel request ${rec?.request_number || ""} sent for approval.`);
      router.push(rec?.id ? AdminRoutes.FUEL_REQUEST_DETAIL.replace(":id", rec.id) : AdminRoutes.FUEL_REQUESTS);
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={AdminRoutes.FUEL_REQUESTS}
        backLabel="All fuel requests"
        title="Request fuel"
        subtitle="Raise this before fuelling. The admin / transport officer approves it and issues a coupon; the driver takes the coupon to the filling station."
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
      <SectionCard title="Vehicle and driver">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Vehicle" required>
            <select className={inputClass} value={vehicle} onChange={(e) => { setVehicle(e.target.value); setTrip(""); }}>
              <option value="">{loadingVehicles ? "Loading vehicles..." : vehicles.length ? "Choose the vehicle" : "No vehicles in the asset register"}</option>
              {vehicles.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
            {v && (
              <p className="text-xs text-gray-600">
                {v.tank ? (
                  <>Tank capacity: <span className="font-semibold">{qty(v.tank)} litres</span></>
                ) : (
                  <span className="text-amber-700">Tank capacity not recorded for this vehicle: add it on the vehicle record so requests can be checked.</span>
                )}
              </p>
            )}
          </Field>
          <Field label="Driver" required>
            <select className={inputClass} value={driver} onChange={(e) => setDriver(e.target.value)}>
              <option value="">Choose the driver</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                  {d.location ? ` (${d.location})` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Approved trip (vehicle request)" help="Optional. Link the approved trip the fuel is for.">
            <select className={inputClass} value={trip} onChange={(e) => setTrip(e.target.value)}>
              <option value="">No trip linked</option>
              {tripsForVehicle.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                  {t.departure ? `, ${fmtDate(t.departure)}` : ""}
                </option>
              ))}
            </select>
            {tripsForVehicle.length === 0 && <p className="text-xs text-gray-500">No approved trip{vehicle ? " for this vehicle" : ""}.</p>}
          </Field>
          <Field label="Current odometer (km)" help={last ? `Last approved reading: ${qty(last.odometer)} km on ${fmtDate(last.date)}.` : vehicle ? "No approved fill-up recorded for this vehicle yet." : undefined}>
            <input type="number" min={0} step={1} className={inputClass} value={odometer} onChange={(e) => setOdometer(e.target.value)} />
            {odoBelow && <p className="text-xs text-amber-700">This is below the last reading ({qty(last?.odometer)} km). Check the odometer.</p>}
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Fuel needed">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field label="Purpose" required help="What the fuel is for (trip, field visit, office run).">
              <textarea className={`${inputClass} h-20`} value={purpose} onChange={(e) => setPurpose(e.target.value)} />
            </Field>
          </div>
          <Field label="Litres needed" required help={v?.tank ? `At most ${qty(v.tank)} litres (the tank capacity).` : "Decimals allowed, e.g. 35.5"}>
            <input
              type="number"
              min={0}
              step="0.01"
              max={v?.tank || undefined}
              className={inputClass}
              value={litresNeeded}
              onChange={(e) => setLitresNeeded(e.target.value)}
            />
            {overTank && (
              <p className="text-xs text-red-700">
                {qty(L)} litres is more than {v?.label} holds ({qty(v?.tank)} litres). Even an empty tank can't take more.
              </p>
            )}
          </Field>
          <Field label="Filling station" help="Optional. The coupon is issued from this station's stock.">
            <select className={inputClass} value={vendor} onChange={(e) => setVendor(e.target.value)}>
              <option value="">Any station</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Project"
            help={
              v?.project
                ? "This vehicle belongs to this project, so its fuel is charged there."
                : "This vehicle has no project (pool vehicle): choose the project the trip is for."
            }
          >
            <select
              className={inputClass}
              value={v?.project || project}
              disabled={!!v?.project}
              onChange={(e) => setProject(e.target.value)}
            >
              <option value="">Not charged to a project</option>
              {v?.project && !projects.some((p) => String(p.id) === v.project) && (
                <option value={v.project}>{v.project_name || "The vehicle's project"}</option>
              )}
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Office" required help="The coupon is issued from this office's stock.">
            <select className={inputClass} value={location} disabled={!!ownOffice} onChange={(e) => setLocation(e.target.value)}>
              <option value="">Choose the office</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </SectionCard>

      <InfoNote>
        Someone other than you and the driver approves the request. A coupon is issued after approval; each coupon pays for one fill-up.
      </InfoNote>
      <div className="flex justify-end">
        <ReasonButton disabledReason={reason} onClick={onSubmit}>
          Send for approval
        </ReasonButton>
      </div>
    </div>
  );
}
