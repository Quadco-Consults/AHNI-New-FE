"use client";

import { Suspense } from "react";
import BinCardDocument from "@/features/admin/components/inventory-management/BinCardDocument";

export default function BinCardPage() {
  return (
    <Suspense fallback={null}>
      <BinCardDocument />
    </Suspense>
  );
}
