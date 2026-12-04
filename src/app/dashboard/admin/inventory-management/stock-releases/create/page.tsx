"use client";

import { Suspense } from "react";
import StockReleaseForm from "@/features/admin/components/stores-policy/stock-releases/StockReleaseForm";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <StockReleaseForm />
    </Suspense>
  );
}
