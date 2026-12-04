"use client";

import { Suspense } from "react";
import { LoadingSpinner } from "@/components/Loading";
import DueDiligenceList from "@/features/procurement/components/compliance/due-diligence/DueDiligenceList";

export default function Page() {
  return (
    <div className="p-4 md:p-6">
      <Suspense fallback={<LoadingSpinner />}>
        <DueDiligenceList />
      </Suspense>
    </div>
  );
}
