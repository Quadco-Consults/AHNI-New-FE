"use client";

import { Suspense } from "react";
import FuelRequestIndex from "@/features/admin/components/fleet-management/fuel-request/index";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FuelRequestIndex />
    </Suspense>
  );
}
