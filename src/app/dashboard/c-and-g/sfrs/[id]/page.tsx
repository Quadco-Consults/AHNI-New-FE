"use client";

import { Suspense } from "react";
import SfrDetail from "@/features/contracts-grants/components/sfr/SfrDetail";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SfrDetail />
    </Suspense>
  );
}
