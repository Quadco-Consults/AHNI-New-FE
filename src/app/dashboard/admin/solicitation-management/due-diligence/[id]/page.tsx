"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { LoadingSpinner } from "@/components/Loading";
import DueDiligenceForm from "@/features/procurement/components/compliance/due-diligence/DueDiligenceForm";

export default function Page() {
  const { id } = useParams() as { id: string };
  return (
    <div className="p-4 md:p-6">
      <Suspense fallback={<LoadingSpinner />}>
        <DueDiligenceForm id={id} />
      </Suspense>
    </div>
  );
}
