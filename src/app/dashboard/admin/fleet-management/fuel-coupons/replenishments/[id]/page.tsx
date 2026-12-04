"use client";

import { Suspense } from "react";
import CouponBatchDetail from "@/features/admin/components/fleet-management/fuel-control/CouponBatchDetail";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <CouponBatchDetail />
    </Suspense>
  );
}
