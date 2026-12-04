"use client";

import { Suspense } from "react";
import CouponRegister from "@/features/admin/components/fleet-management/fuel-control/CouponRegister";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <CouponRegister />
    </Suspense>
  );
}
