"use client";

import { Suspense } from "react";
import CouponBatchList from "@/features/admin/components/fleet-management/fuel-control/CouponBatchList";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <CouponBatchList />
    </Suspense>
  );
}
