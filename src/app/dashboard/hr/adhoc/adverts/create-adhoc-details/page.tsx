"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AdhocAdvertEditForm, {
  AdhocAdvertCreateHint,
} from "@/features/programs/components/adhoc-management/AdhocAdvertEditForm";

// The advert "Edit" button links here with ?id=...; this used to render the consultancy
// application form.
function Inner() {
  const id = useSearchParams()?.get("id");
  return id ? <AdhocAdvertEditForm id={id} /> : <AdhocAdvertCreateHint />;
}

export default function CreateAdhocDetailsPage() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}
