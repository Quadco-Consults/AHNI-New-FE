"use client";

import { Suspense } from "react";
import FrameworkAgreementDetail from "@/features/procurement/components/framework-agreements/FrameworkAgreementDetail";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FrameworkAgreementDetail />
    </Suspense>
  );
}
