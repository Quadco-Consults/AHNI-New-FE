"use client";

/** Fuel requests: raised before fuelling, approved, a coupon issued, then fuelled. */
import Link from "next/link";
import { useMemo, useState } from "react";
import { AdminRoutes } from "@/constants/RouterConstants";
import { ListTable, StatusPill, fmtDate, inputClass, td, tdNum } from "@/components/workflow/RecordUi";
import { useLocationOptions } from "@/features/admin/controllers/storesPolicyController";
import {
  REQUEST_STATUS,
  REQUEST_TONES,
  fuelRequests,
  litres,
  useVehicleOptions,
} from "@/features/admin/controllers/fuelControlController";

export default function FuelRequestList() {
  const [status, setStatus] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [location, setLocation] = useState("");
  const [search, setSearch] = useState("");
  const { data: vehicles } = useVehicleOptions();
  const { data: locations } = useLocationOptions();
  const { data = [], isLoading, error } = fuelRequests.useList({ status, vehicle, location });

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return data;
    return data.filter((r) =>
      [r.request_number, r.vehicle_name, r.driver_name, r.purpose, r.coupon?.serial_number]
        .filter(Boolean)
        .some((x) => String(x).toLowerCase().includes(s))
    );
  }, [data, search]);

  const waiting = data.filter((r) => r.status === "PENDING").length;
  const toIssue = data.filter((r) => r.status === "APPROVED").length;
  const toRecord = data.filter((r) => r.status === "COUPON_ISSUED").length;

  return (
    <div className="space-y-4">
      {!status && data.length > 0 && (
        <p className="text-sm text-gray-600">
          {waiting} awaiting approval, {toIssue} approved without a coupon, {toRecord} with a coupon issued and the fill-up not yet recorded.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <input
          className={`${inputClass} !w-64`}
          placeholder="Search number, vehicle, driver, coupon"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search fuel requests"
        />
        <select className={`${inputClass} !w-56`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          {Object.entries(REQUEST_STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select className={`${inputClass} !w-60`} value={vehicle} onChange={(e) => setVehicle(e.target.value)} aria-label="Vehicle">
          <option value="">All vehicles</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
        <select className={`${inputClass} !w-56`} value={location} onChange={(e) => setLocation(e.target.value)} aria-label="Office">
          <option value="">All offices</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>
      {!isLoading && !error && rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">
          {data.length === 0 && !status && !vehicle && !location
            ? "No fuel requests yet. Use \"Request fuel\" before fuelling a vehicle."
            : "No fuel request matches these filters."}
        </div>
      ) : (
        <ListTable
          head={["Request no.", "Date", "Vehicle", "Driver", "Purpose", "Litres", "Coupon", "Status", ""]}
          isLoading={isLoading}
          error={error}
          empty={false}
        >
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-gray-100">
              <td className={`${td} whitespace-nowrap font-medium text-gray-900`}>{r.request_number}</td>
              <td className={`${td} whitespace-nowrap`}>{fmtDate(r.created_datetime)}</td>
              <td className={td}>{r.vehicle_name}</td>
              <td className={td}>{r.driver_name || "-"}</td>
              <td className={`${td} max-w-xs truncate`} title={r.purpose}>
                {r.purpose}
              </td>
              <td className={tdNum}>{litres(r.litres_requested)}</td>
              <td className={td}>{r.coupon?.serial_number || "-"}</td>
              <td className={td}>
                <StatusPill status={r.status} label={REQUEST_STATUS[r.status]} tones={REQUEST_TONES} />
              </td>
              <td className={`${td} text-right`}>
                <Link className="text-blue-700 hover:underline" href={AdminRoutes.FUEL_REQUEST_DETAIL.replace(":id", r.id)}>
                  Open
                </Link>
              </td>
            </tr>
          ))}
        </ListTable>
      )}
    </div>
  );
}
