"use client";

import { Suspense } from "react";
import CouponBatchCreate from "@/features/admin/components/fleet-management/fuel-control/CouponBatchCreate";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <CouponBatchCreate />
    </Suspense>
  );
}
