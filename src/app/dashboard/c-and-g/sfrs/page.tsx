"use client";

import { Suspense } from "react";
import SfrList from "@/features/contracts-grants/components/sfr/SfrList";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SfrList />
    </Suspense>
  );
}
