"use client";

import { Suspense } from "react";
import StoreInspectionDetail from "@/features/admin/components/stores-policy/store-inspections/StoreInspectionDetail";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <StoreInspectionDetail />
    </Suspense>
  );
}
