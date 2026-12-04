"use client";

import { Suspense } from "react";
import FrameworkAgreementForm from "@/features/procurement/components/framework-agreements/FrameworkAgreementForm";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FrameworkAgreementForm />
    </Suspense>
  );
}
