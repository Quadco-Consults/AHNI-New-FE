"use client";

import { Loading } from "@/components/Loading";
import dynamic from "next/dynamic";
import BackNavigation from "@/components/BackNavigation";

const ApplicationDetails = dynamic(
  () =>
    import(
      "@/features/contracts-grants/components/contract-management/consultant-management/create/ApplicationDetails"
    ),
  {
    ssr: false,
    loading: () => <Loading />,
  }
);

export default function FacilitatorApplicationDetailsPage() {
  return (
    <div className="space-y-4">
      <BackNavigation />
      <ApplicationDetails />
    </div>
  );
}