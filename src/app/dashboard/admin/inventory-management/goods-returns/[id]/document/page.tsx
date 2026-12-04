"use client";

import { Suspense } from "react";
import GoodsReturnDocument from "@/features/admin/components/stores-policy/goods-returns/GoodsReturnDocument";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <GoodsReturnDocument />
    </Suspense>
  );
}
