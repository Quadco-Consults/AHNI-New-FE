"use client";

import { Suspense } from "react";
import { LoadingSpinner } from "@/components/Loading";
import DueDiligenceForm from "@/features/procurement/components/compliance/due-diligence/DueDiligenceForm";

export default function Page() {
  return (
    <div className="p-4 md:p-6">
      <Suspense fallback={<LoadingSpinner />}>
        <DueDiligenceForm />
      </Suspense>
    </div>
  );
}
