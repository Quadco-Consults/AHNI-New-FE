"use client";

import { Suspense } from "react";
import StoreInspectionDocument from "@/features/admin/components/stores-policy/store-inspections/StoreInspectionDocument";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <StoreInspectionDocument />
    </Suspense>
  );
}
