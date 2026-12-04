"use client";

import { Suspense } from "react";
import FuelCheckCreate from "@/features/admin/components/fleet-management/fuel-control/FuelCheckCreate";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FuelCheckCreate />
    </Suspense>
  );
}
