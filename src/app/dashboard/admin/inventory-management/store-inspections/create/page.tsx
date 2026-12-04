"use client";

import { Suspense } from "react";
import StoreInspectionCreate from "@/features/admin/components/stores-policy/store-inspections/StoreInspectionCreate";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <StoreInspectionCreate />
    </Suspense>
  );
}
