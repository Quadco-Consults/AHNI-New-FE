"use client";

import { Suspense } from "react";
import SubAwardTracker from "@/features/contracts-grants/components/sfr/SubAwardTracker";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SubAwardTracker />
    </Suspense>
  );
}
