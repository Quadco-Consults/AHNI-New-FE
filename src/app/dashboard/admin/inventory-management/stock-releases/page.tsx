"use client";

import { Suspense } from "react";
import StockReleaseList from "@/features/admin/components/stores-policy/stock-releases/StockReleaseList";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <StockReleaseList />
    </Suspense>
  );
}
