"use client";

import { Suspense } from "react";
import { LoadingSpinner } from "@/components/Loading";
import VendorSelectionCommittees from "@/features/procurement/components/compliance/vendor-selection/VendorSelectionCommittees";

export default function Page() {
  return (
    <div className="p-4 md:p-6">
      <Suspense fallback={<LoadingSpinner />}>
        <VendorSelectionCommittees />
      </Suspense>
    </div>
  );
}
