"use client";

import { Suspense } from "react";
import FuelReport from "@/features/admin/components/fleet-management/fuel-control/FuelReport";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FuelReport />
    </Suspense>
  );
}
