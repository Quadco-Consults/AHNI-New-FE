"use client";

import { Suspense } from "react";
import FuelRequestSlip from "@/features/admin/components/fleet-management/fuel-request/control/FuelRequestSlip";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FuelRequestSlip />
    </Suspense>
  );
}
