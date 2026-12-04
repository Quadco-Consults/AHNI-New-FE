"use client";

import { Suspense } from "react";
import OverdueSfrs from "@/features/contracts-grants/components/sfr/OverdueSfrs";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <OverdueSfrs />
    </Suspense>
  );
}
