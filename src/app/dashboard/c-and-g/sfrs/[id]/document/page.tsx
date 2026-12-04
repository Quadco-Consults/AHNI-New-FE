"use client";

import { Suspense } from "react";
import SfrDocument from "@/features/contracts-grants/components/sfr/SfrDocument";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SfrDocument />
    </Suspense>
  );
}
