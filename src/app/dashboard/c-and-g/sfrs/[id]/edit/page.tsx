"use client";

import { Suspense } from "react";
import SfrForm from "@/features/contracts-grants/components/sfr/SfrForm";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SfrForm />
    </Suspense>
  );
}
