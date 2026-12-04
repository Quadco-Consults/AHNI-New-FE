"use client";

import { Suspense } from "react";
import { LoadingSpinner } from "@/components/Loading";
import PrequalifiedVendorLists from "@/features/procurement/components/compliance/vendor-selection/PrequalifiedVendorLists";

export default function Page() {
  return (
    <div className="p-4 md:p-6">
      <Suspense fallback={<LoadingSpinner />}>
        <PrequalifiedVendorLists />
      </Suspense>
    </div>
  );
}
