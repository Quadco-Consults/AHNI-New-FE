"use client";

import { Suspense } from "react";
import { LoadingSpinner } from "@/components/Loading";
import JustificationForm from "@/features/procurement/components/compliance/justifications/JustificationForm";

export default function Page() {
  return (
    <div className="p-4 md:p-6">
      <Suspense fallback={<LoadingSpinner />}>
        <JustificationForm />
      </Suspense>
    </div>
  );
}
