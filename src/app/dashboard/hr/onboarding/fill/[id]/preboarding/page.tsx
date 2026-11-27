"use client";

import { useParams } from "next/navigation";
import PreboardingFormPage from "@/features/hr/components/offer/PreboardingFormPage";

/** HR fills a candidate's pre-boarding form on their behalf. */
export default function FillPreboardingPage() {
  const params = useParams();
  return <PreboardingFormPage applicationId={String(params?.id ?? "")} />;
}
