"use client";

import { Suspense } from "react";
import FuelRequestCreate from "@/features/admin/components/fleet-management/fuel-request/control/FuelRequestCreate";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FuelRequestCreate />
    </Suspense>
  );
}
