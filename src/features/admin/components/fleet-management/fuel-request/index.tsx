"use client";

/** Vehicle fuel: fuel requests (raised before fuelling), the fill-up history by vehicle, and fill-ups by
 * filling station (vendor tracking and raising payment from the station's invoice). */
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fuel, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminRoutes } from "@/constants/RouterConstants";
import { PageHeader } from "@/components/workflow/RecordUi";
import VehicleFuelRequest from "./_components/VehicleFuelRequest";
import VendorFuelRequest from "./_components/VendorFuelRequest";
import FuelRequestList from "./control/FuelRequestList";
import FuelNav, { useIsFleetOfficer } from "../fuel-control/FuelNav";

const TABS = ["requests", "fill-ups", "vendor"] as const;
type Tab = (typeof TABS)[number];

export default function FuelConsumptionHomePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || AdminRoutes.FUEL_REQUESTS;
  const typeParam = searchParams?.get("type") || "";
  // ?type=vehicle was the old name of the fill-up history tab
  const fleet = useIsFleetOfficer();
  const active: Tab = !fleet ? "requests" : typeParam === "vendor" ? "vendor" : typeParam === "fill-ups" || typeParam === "vehicle" ? "fill-ups" : "requests";

  const onTab = (value: string) => {
    const p = new URLSearchParams(searchParams?.toString() || "");
    if (value === "requests") p.delete("type");
    else p.set("type", value);
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div className="space-y-5">
      <FuelNav />
      <PageHeader
        title="Vehicle fuel"
        subtitle="Fuel is requested before fuelling. The admin / transport officer approves the request and issues a coupon; the fill-up is then recorded against the request and approved by someone other than the driver or the person who recorded it."
        actions={
          <>
            {fleet && (
              <Link href={AdminRoutes.CREATE_FUEL_CONSUMPTION}>
                <Button variant="outline" className="gap-2">
                  <Fuel size={16} /> Record a fill-up
                </Button>
              </Link>
            )}
            <Link href={AdminRoutes.FUEL_REQUEST_CREATE}>
              <Button className="gap-2">
                <Plus size={16} /> Request fuel
              </Button>
            </Link>
          </>
        }
      />
      <Tabs value={active} onValueChange={onTab}>
        {fleet && (
          <TabsList>
            <TabsTrigger value="requests">Fuel requests</TabsTrigger>
            <TabsTrigger value="fill-ups">Fill-ups by vehicle</TabsTrigger>
            <TabsTrigger value="vendor">Fill-ups by station</TabsTrigger>
          </TabsList>
        )}
        <TabsContent value="requests" className="pt-4">
          <FuelRequestList />
        </TabsContent>
        <TabsContent value="fill-ups" className="pt-4">
          <VehicleFuelRequest />
        </TabsContent>
        <TabsContent value="vendor" className="pt-4">
          <VendorFuelRequest />
        </TabsContent>
      </Tabs>
    </div>
  );
}
