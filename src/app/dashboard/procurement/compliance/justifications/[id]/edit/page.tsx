"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { LoadingSpinner } from "@/components/Loading";
import JustificationForm from "@/features/procurement/components/compliance/justifications/JustificationForm";

export default function Page() {
  const { id } = useParams() as { id: string };
  return (
    <div className="p-4 md:p-6">
      <Suspense fallback={<LoadingSpinner />}>
        <JustificationForm id={id} />
      </Suspense>
    </div>
  );
}
