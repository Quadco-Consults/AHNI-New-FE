"use client";

export const dynamic = "force-dynamic";
import { Loading } from "@/components/Loading";
import dynamicImport from "next/dynamic";
import BackNavigation from "@/components/BackNavigation";

const CreateFacilitatorApplicant = dynamicImport(
  () =>
    import(
      "@/features/contracts-grants/components/facilitator-management/applicant/CreateApplicant"
    ),
  {
    ssr: false,
    loading: () => <Loading />,
  }
);

export default function CreateFacilitatorApplicantPage() {
  return (
    <div className="space-y-4">
      <BackNavigation />
      <CreateFacilitatorApplicant />
    </div>
  );
}