"use client";

import { Suspense } from "react";
import FuelCheckDocument from "@/features/admin/components/fleet-management/fuel-control/FuelCheckDocument";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FuelCheckDocument />
    </Suspense>
  );
}
