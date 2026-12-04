"use client";

import { Suspense } from "react";
import GoodsReturnDetail from "@/features/admin/components/stores-policy/goods-returns/GoodsReturnDetail";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <GoodsReturnDetail />
    </Suspense>
  );
}
