"use client";

import { Suspense } from "react";
import FuelCheckList from "@/features/admin/components/fleet-management/fuel-control/FuelCheckList";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FuelCheckList />
    </Suspense>
  );
}
