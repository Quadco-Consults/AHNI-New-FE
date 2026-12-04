"use client";

import { Suspense } from "react";
import GoodsReturnForm from "@/features/admin/components/stores-policy/goods-returns/GoodsReturnForm";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <GoodsReturnForm />
    </Suspense>
  );
}
