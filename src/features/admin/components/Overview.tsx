import React from "react";
import Link from "next/link";
import CarIcon from "assets/svgs/CarIcon";
import RequestIcon from "assets/svgs/RequestIcon";
import Card from "@/components/Card";
import { Label } from "@/components/ui/label";
import { useApiGet } from "@/lib/apiResource";

// Admin's home page, from live figures (it was a mock-up: "card 1", "82 Available Vehicles", three
// "Hand Stanitizer" rows and a made-up price chart).
type OverviewData = {
  office: string | null;
  vehicles: number;
  vehicle_requests_open: number;
  vehicle_requests_this_month: number;
  maintenance_open: number;
  fuel_coupons_in_stock: number;
  payment_requests_pending: number;
  low_stock: { item: string; store: string; quantity: number; re_order_level: number; unit: string }[];
};

const Stat = ({ label, value, href, icon }: { label: string; value: number | string; href: string; icon?: React.ReactNode }) => (
  <Link href={href} className="block">
    <Card className="h-full p-4 transition hover:shadow-md">
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-xs text-gray-600">{label}</p>
        </div>
      </div>
    </Card>
  </Link>
);

const Overview = () => {
  const q = useApiGet<any>("admins/overview/", {});
  const d: OverviewData | undefined = (q.data as any)?.data ?? (q.data as any);
  const n = (v?: number) => (q.isLoading ? "…" : v ?? 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Admin overview</h2>
        <p className="text-sm text-gray-600">{d?.office ? `${d.office}` : "All offices"}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Vehicles in the register" value={n(d?.vehicles)} href="/dashboard/admin/inventory-management/assets" icon={<CarIcon />} />
        <Stat label="Vehicle requests waiting (review or assignment)" value={n(d?.vehicle_requests_open)}
              href="/dashboard/admin/fleet-management/vehicle-request" icon={<RequestIcon />} />
        <Stat label="Vehicle requests this month" value={n(d?.vehicle_requests_this_month)} href="/dashboard/admin/fleet-management/vehicle-request" />
        <Stat label="Maintenance tickets open (vehicles, facilities, assets)" value={n(d?.maintenance_open)}
              href="/dashboard/admin/fleet-management/vehicle-maintenance" />
        <Stat label="Fuel coupons in stock" value={n(d?.fuel_coupons_in_stock)} href="/dashboard/admin/fleet-management/fuel-coupons" />
        <Stat label="Payment requests in approval" value={n(d?.payment_requests_pending)} href="/dashboard/admin/payment-request" />
      </div>

      <Card className="p-4">
        <h3 className="mb-2 text-lg font-semibold">Low stock</h3>
        <p className="mb-3 text-xs text-gray-500">Items at or below their re-order level in a store.</p>
        {q.isLoading ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : !d?.low_stock?.length ? (
          <p className="text-sm text-gray-600">Nothing is at or below its re-order level.</p>
        ) : (
          d.low_stock.map((s, i) => (
            <div key={`${s.item}-${s.store}-${i}`} className="flex items-center gap-x-4 border-b py-2 last:border-0">
              <div className="flex-1">
                <p className="text-sm font-semibold">{s.item}</p>
                <p className="text-xs text-gray-500">
                  {s.store}: {s.quantity} {s.unit} left (re-order at {s.re_order_level})
                </p>
              </div>
              <Label className="rounded-full bg-red-100 px-2 py-1 text-[10px] text-red-600">Low</Label>
            </div>
          ))
        )}
      </Card>
    </div>
  );
};

export default Overview;
