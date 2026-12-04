"use client";

/** Links between the vehicle fuel screens. */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { AdminRoutes } from "@/constants/RouterConstants";
import { useApiGet } from "@/lib/apiResource";

/** Whether the signed-in user is fleet staff (admin / transport / management): asked of the server, so the
 * screens follow the same rule it enforces. Fleet staff manage coupons, fill-ups, checks and the report;
 * other staff only raise and follow their own fuel requests. */
export function useFuelMe(): { is_fleet_officer: boolean; sees_all_offices: boolean; office: { id: string | number; name: string } | null } {
  const q = useApiGet<any>("admins/fleets/fuel-requests/me/", {});
  const d = (q.data as any)?.data ?? q.data;
  return { is_fleet_officer: !!d?.is_fleet_officer, sees_all_offices: !!d?.sees_all_offices, office: d?.office ?? null };
}

export function useIsFleetOfficer(): boolean {
  return useFuelMe().is_fleet_officer;
}

const LINKS = [
  { href: AdminRoutes.FUEL_REQUESTS, label: "Fuel requests" },
  { href: AdminRoutes.FUEL_COUPONS, label: "Coupon register" },
  { href: AdminRoutes.FUEL_COUPON_BATCHES, label: "Coupon replenishments" },
  { href: AdminRoutes.FUEL_CHECKS, label: "Fuel checks" },
  { href: AdminRoutes.FUEL_REPORT, label: "Fuel report" },
];

export default function FuelNav() {
  const path = usePathname() || "";
  const fleet = useIsFleetOfficer();
  if (!fleet) return null; // staff see only their fuel requests
  // the longest matching link is the current one (the register's path is a prefix of the replenishments')
  const current = LINKS.filter((l) => path.startsWith(l.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav className="flex flex-wrap gap-1 border-b border-gray-200 pb-2 text-sm" aria-label="Vehicle fuel">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={cn(
            "rounded-md px-3 py-1.5",
            current === l.href ? "bg-[#0C2957] text-white" : "text-gray-700 hover:bg-gray-100"
          )}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
