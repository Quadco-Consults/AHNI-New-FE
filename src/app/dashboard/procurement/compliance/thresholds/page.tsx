"use client";

import { Suspense } from "react";
import { LoadingSpinner } from "@/components/Loading";
import ThresholdTable from "@/features/procurement/components/compliance/ThresholdTable";

export default function Page() {
  return (
    <div className="p-4 md:p-6">
      <Suspense fallback={<LoadingSpinner />}>
        <ThresholdTable />
      </Suspense>
    </div>
  );
}
