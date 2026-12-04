"use client";

import { Suspense } from "react";
import StoreInspectionList from "@/features/admin/components/stores-policy/store-inspections/StoreInspectionList";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <StoreInspectionList />
    </Suspense>
  );
}
