"use client";

import { Suspense } from "react";
import AssetRegisterDocument from "@/features/admin/components/assets/AssetRegisterDocument";

export default function AssetRegisterPage() {
  return (
    <Suspense fallback={null}>
      <AssetRegisterDocument />
    </Suspense>
  );
}
