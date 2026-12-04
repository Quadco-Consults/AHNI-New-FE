"use client";

import { Suspense } from "react";
import StockReleaseDetail from "@/features/admin/components/stores-policy/stock-releases/StockReleaseDetail";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <StockReleaseDetail />
    </Suspense>
  );
}
