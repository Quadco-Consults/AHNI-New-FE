"use client";

import { useParams } from "next/navigation";
import NewStaffFormPage from "@/features/hr/components/offer/NewStaffFormPage";

/** HR records the terms acceptance and fills the onboarding form on the new staff member's behalf. */
export default function FillOnboardingPage() {
  const params = useParams();
  return <NewStaffFormPage applicationId={String(params?.id ?? "")} />;
}
