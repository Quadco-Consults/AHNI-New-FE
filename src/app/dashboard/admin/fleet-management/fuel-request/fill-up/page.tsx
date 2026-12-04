"use client";

import { Suspense } from "react";
import FillUpPage from "@/features/admin/components/fleet-management/fuel-request/control/FillUpPage";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FillUpPage />
    </Suspense>
  );
}
