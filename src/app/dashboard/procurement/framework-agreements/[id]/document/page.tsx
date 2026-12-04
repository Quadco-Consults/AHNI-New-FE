"use client";

import { Suspense } from "react";
import FrameworkAgreementDocument from "@/features/procurement/components/framework-agreements/FrameworkAgreementDocument";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FrameworkAgreementDocument />
    </Suspense>
  );
}
