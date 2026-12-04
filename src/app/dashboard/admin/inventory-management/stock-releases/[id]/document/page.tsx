"use client";

import { Suspense } from "react";
import StockReleaseDocument from "@/features/admin/components/stores-policy/stock-releases/StockReleaseDocument";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <StockReleaseDocument />
    </Suspense>
  );
}
