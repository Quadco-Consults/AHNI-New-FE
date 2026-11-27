"use client";

export const dynamic = "force-dynamic";
import OrganizationDetails from "@/features/contracts-grants/components/sub-grant/awards/id/submission/id/organization-details";
import BackNavigation from "@/components/BackNavigation";

export default function OrganizationDetailsPage() {
    return (
      <div className="space-y-4">
        <BackNavigation />
        <OrganizationDetails />
      </div>
    );
}