/**
 * Vehicle fuel control, backend modules/adminapp/endpoints/fleet_management/fuel_control.py and
 * modules/adminapp/fuel_service.py:
 *   coupon replenishments (approved by the Director of Finance), the coupon register, fuel requests raised
 *   before fuelling (approved by the admin / transport officer, then a coupon is issued), fill-ups recorded
 *   against the request (fuel-consumptions), monthly / surprise fuel checks and the per-vehicle fuel report.
 * Generator diesel is not covered.
 */
import { apiResource, unwrapList, useApiGet } from "@/lib/apiResource";
import type { Tone } from "@/components/workflow/RecordUi";
import { CATEGORY_IDS } from "@/constants/categories";
import { useActiveFrameworkAgreements } from "@/features/procurement/controllers/frameworkAgreementController";

const FLEET = "admins/fleets/";

// ------------------------------------------------------------------ coupon replenishments
export type FuelCouponBatch = {
  id: string;
  batch_number: string;
  vendor: string;
  vendor_name?: string | null;
  location: string;
  location_name?: string | null;
  serial_prefix: string;
  serial_from: number;
  serial_to: number;
  count: number;
  in_stock: number;
  coupon_value?: string | null;
  reason: string;
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "RECEIVED" | "REJECTED";
  created_by?: string | null;
  created_by_name?: string | null;
  approved_by?: string | null;
  approved_by_name?: string | null;
  approved_at?: string | null;
  decision_comment?: string;
  received_at?: string | null;
};
export const BATCH_STATUS: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Awaiting the Director of Finance",
  APPROVED: "Approved, to be received",
  RECEIVED: "Received into the register",
  REJECTED: "Rejected",
};
export const BATCH_TONES: Record<string, Tone> = {
  DRAFT: "outline",
  SUBMITTED: "underReview",
  APPROVED: "info",
  RECEIVED: "approved",
  REJECTED: "rejected",
};
export const couponBatches = apiResource<FuelCouponBatch>(`${FLEET}fuel-coupon-batches/`);

/** The serials a range gives, as the backend writes them (zero padded to at least 4 digits). */
export function serialOf(prefix: string, n: number, to: number) {
  const width = Math.max(String(to).length, 4);
  return `${prefix || ""}${String(n).padStart(width, "0")}`;
}

// ------------------------------------------------------------------ coupon register
export type FuelCoupon = {
  id: string;
  serial_number: string;
  batch: string;
  batch_number: string;
  vendor_name?: string | null;
  status: "IN_STOCK" | "ISSUED" | "USED" | "CANCELLED" | "LOST";
  issued_to?: string | null;
  request_number?: string | null;
  vehicle?: string | null;
  issued_at?: string | null;
  note: string;
};
export const COUPON_STATUS: Record<string, string> = {
  IN_STOCK: "In stock",
  ISSUED: "Issued",
  USED: "Used",
  CANCELLED: "Cancelled",
  LOST: "Lost",
};
export const COUPON_TONES: Record<string, Tone> = {
  IN_STOCK: "approved",
  ISSUED: "underReview",
  USED: "outline",
  CANCELLED: "rejected",
  LOST: "warning",
};
export const coupons = apiResource<FuelCoupon>(`${FLEET}fuel-coupons/`);

export type Paged<T> = { pagination?: { count: number; page: number; page_size: number; total_pages: number }; results: T[] };

/** One page of the coupon register (it can hold thousands of serials). */
export const useCouponPage = (filters: { status?: string; batch?: string; search?: string; page?: number; size?: number }) =>
  useApiGet<Paged<FuelCoupon>>(`${FLEET}fuel-coupons/`, { page: 1, size: 50, ...filters });

// ------------------------------------------------------------------ fuel requests
export type FuelRequest = {
  id: string;
  request_number: string;
  vehicle: string;
  vehicle_name: string;
  driver: string;
  driver_name?: string | null;
  vehicle_request?: string | null;
  purpose: string;
  project?: string | null;
  project_name?: string | null;
  vehicle_project?: { id: string; name: string } | null;
  issued_by_name?: string | null;
  location: string;
  vendor?: string | null;
  vendor_name?: string | null;
  litres_requested: string;
  odometer_now?: number | null;
  status: "PENDING" | "APPROVED" | "COUPON_ISSUED" | "FUELLED" | "REJECTED" | "CANCELLED";
  status_display?: string;
  coupon?: { id: string; serial_number: string; status: string } | null;
  fill_up?: { id: string; quantity: string; amount: string; status: string; flags: string[] } | null;
  created_by?: string | null;
  created_by_name?: string | null;
  approved_by?: string | null;
  approved_by_name?: string | null;
  approved_at?: string | null;
  decision_comment?: string;
  created_datetime?: string;
};
export const REQUEST_STATUS: Record<string, string> = {
  PENDING: "Pending approval",
  APPROVED: "Approved, coupon to issue",
  COUPON_ISSUED: "Coupon issued",
  FUELLED: "Fuelled",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};
export const REQUEST_TONES: Record<string, Tone> = {
  PENDING: "pending",
  APPROVED: "info",
  COUPON_ISSUED: "underReview",
  FUELLED: "approved",
  REJECTED: "rejected",
  CANCELLED: "outline",
};
export const fuelRequests = apiResource<FuelRequest>(`${FLEET}fuel-requests/`);

// ------------------------------------------------------------------ fill-ups (existing fuel consumption records)
export type FillUpCreated = {
  id: string;
  quantity: string;
  amount: string;
  price_per_litre: string;
  odometer: number;
  date: string;
  fuel_coupon: string;
  flags?: string[];
  status: string;
};
export const fillUps = apiResource<any>(`${FLEET}fuel-consumptions/`);
export const FILL_UP_STATUS: Record<string, string> = { PENDING: "Pending approval", APPROVED: "Approved", REJECTED: "Rejected" };
export const FILL_UP_TONES: Record<string, Tone> = { PENDING: "pending", APPROVED: "approved", REJECTED: "rejected" };

export const useLastOdometer = (vehicle?: string | null) => {
  const q = useApiGet<any>(`${FLEET}fuel-consumptions/vehicle/${vehicle}/last-odometer/`, {}, !!vehicle);
  const d = q.data;
  return {
    ...q,
    last: d && Number(d.last_odometer) > 0 ? { odometer: Number(d.last_odometer), date: d.last_fuel_date as string | null } : null,
  };
};

// ------------------------------------------------------------------ fuel checks and report
export type VehicleSummary = {
  vehicle: string;
  plate_number?: string | null;
  fill_ups: number;
  litres: string;
  value: string;
  first_odometer: number;
  last_odometer: number;
  km: number;
  km_per_litre: string | null;
  flags: string[];
};
export type FuelCheck = {
  id: string;
  kind: "MONTHLY" | "SURPRISE";
  location?: string | null;
  location_name?: string | null;
  period_start: string;
  period_end: string;
  checked_by: string;
  checked_by_name?: string | null;
  coupons_counted?: number | null;
  coupons_expected?: number | null;
  coupon_difference?: number | null;
  findings: string;
  actions: string;
  summary: { vehicles?: VehicleSummary[] };
  created_datetime?: string;
};
export const CHECK_KINDS = [
  { value: "MONTHLY", label: "Monthly check" },
  { value: "SURPRISE", label: "Surprise check" },
];
export const fuelChecks = apiResource<FuelCheck>(`${FLEET}fuel-checks/`);

export const useFuelReport = (params: { date_from?: string; date_to?: string; location?: string }, enabled = true) =>
  useApiGet<VehicleSummary[]>(`${FLEET}fuel-report/`, params, enabled);

// ------------------------------------------------------------------ lookups
export type VehicleOption = {
  id: string;
  name: string;
  plate?: string | null;
  tank?: number | null;
  location?: string | null;
  project?: string | null;
  project_name?: string | null;
  label: string;
};
export const useVehicleOptions = () => {
  // the vehicle category is found by name (as the asset form does), falling back to the known id
  const cats = useApiGet<any>("config/category/", { page: 1, size: 500 });
  const vehicleCat =
    unwrapList<any>(cats.data).find((c) => String(c.name || "").toLowerCase().includes("vehicle"))?.id || CATEGORY_IDS.VEHICLE;
  // parent_category_id takes the category and its sub-categories
  const q = useApiGet<any>("config/items/", { page: 1, size: 500, parent_category_id: vehicleCat }, !cats.isLoading);
  const data: VehicleOption[] = unwrapList<any>(q.data).map((v) => {
    const tank = v.fuel_tank_capacity === null || v.fuel_tank_capacity === undefined || v.fuel_tank_capacity === "" ? null : Number(v.fuel_tank_capacity);
    return {
      id: String(v.id),
      name: v.name,
      plate: v.plate_number,
      tank: tank && isFinite(tank) ? tank : null,
      location: typeof v.location === "object" ? v.location?.id : v.location,
      project: v.project && typeof v.project === "object" ? String(v.project.id) : v.project ? String(v.project) : null,
      project_name: v.project && typeof v.project === "object" ? v.project.name || v.project.title || null : null,
      label: [v.name, v.plate_number ? `(${v.plate_number})` : ""].filter(Boolean).join(" "),
    };
  });
  return { ...q, data };
};

/** Employees who can drive (id is the employee; user_id lets us tell when the signed-in user is the driver). */
export type DriverOption = { id: string; user_id?: string | null; name: string; location?: string | null };
export const useDriverOptions = () => {
  const q = useApiGet<any>(`${FLEET}fuel-consumptions/available-drivers/`);
  return { ...q, data: unwrapList<DriverOption>(q.data) };
};

export const useStationOptions = () => {
  const q = useApiGet<any>(`${FLEET}fuel-consumptions/available-vendors/`);
  return { ...q, data: unwrapList<any>(q.data).map((v) => ({ id: String(v.id), name: v.company_name as string })) };
};

export const useFcoOptions = () => {
  const q = useApiGet<any>(`${FLEET}fuel-consumptions/available-fcos/`);
  return { ...q, data: unwrapList<any>(q.data).map((f) => ({ id: String(f.id), name: [f.code, f.name].filter(Boolean).join(" - ") })) };
};

/** Approved trips (vehicle requests) a fuel request can be linked to. */
export const useTripOptions = () => {
  const q = useApiGet<any>(`${FLEET}vehicles/requests/`, { page: 1, size: 200 });
  const data = unwrapList<any>(q.data)
    .filter((t) => ["APPROVED", "COMPLETED", "ASSIGNED"].includes(String(t.status || "").toUpperCase()))
    .map((t) => ({
      id: String(t.id),
      label: [t.travel_destination, t.purpose_of_travel].filter(Boolean).join(": ") || String(t.id).slice(0, 8),
      departure: t.departure_datetime as string | undefined,
      vehicles: ((t.requested_vehicles || []) as { id: string; name: string }[]).map((v) => String(v.id)),
    }));
  return { ...q, data };
};

const PUMP_WORDS = ["petrol", "pms", "fuel", "premium motor spirit"];

/** The pump price agreed with a filling station (an approved framework agreement in force), as the server checks it. */
export const useAgreedPrice = (vendor?: string | null) => {
  const q = useActiveFrameworkAgreements(vendor);
  let price: number | null = null;
  let agreement: string | null = null;
  for (const fa of q.data || []) {
    const it = (fa.items || []).find((i) => PUMP_WORDS.some((w) => (i.description || "").toLowerCase().includes(w)));
    if (it) {
      price = Number(it.unit_price);
      agreement = fa.agreement_number;
      break;
    }
  }
  return { ...q, price, agreement };
};

export const litres = (v: unknown) => {
  if (v === null || v === undefined || v === "") return "-";
  const n = Number(v);
  return isFinite(n) ? `${n.toLocaleString("en-NG", { maximumFractionDigits: 2 })} L` : String(v);
};
