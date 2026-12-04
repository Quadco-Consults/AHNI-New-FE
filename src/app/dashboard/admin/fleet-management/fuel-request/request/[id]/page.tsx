"use client";

import { Suspense } from "react";
import FuelRequestDetail from "@/features/admin/components/fleet-management/fuel-request/control/FuelRequestDetail";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FuelRequestDetail />
    </Suspense>
  );
}
