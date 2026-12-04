"use client";

import { Suspense } from "react";
import GoodsReturnList from "@/features/admin/components/stores-policy/goods-returns/GoodsReturnList";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <GoodsReturnList />
    </Suspense>
  );
}
