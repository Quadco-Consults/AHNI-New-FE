"use client";

import { Suspense } from "react";
import FrameworkAgreementList from "@/features/procurement/components/framework-agreements/FrameworkAgreementList";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FrameworkAgreementList />
    </Suspense>
  );
}
