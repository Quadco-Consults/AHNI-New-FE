"use client";

import { Suspense } from "react";
import FuelCheckDetail from "@/features/admin/components/fleet-management/fuel-control/FuelCheckDetail";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FuelCheckDetail />
    </Suspense>
  );
}
