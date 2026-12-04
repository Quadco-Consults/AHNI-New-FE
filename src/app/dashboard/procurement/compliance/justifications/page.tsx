"use client";

import { Suspense } from "react";
import { LoadingSpinner } from "@/components/Loading";
import JustificationList from "@/features/procurement/components/compliance/justifications/JustificationList";

export default function Page() {
  return (
    <div className="p-4 md:p-6">
      <Suspense fallback={<LoadingSpinner />}>
        <JustificationList />
      </Suspense>
    </div>
  );
}
