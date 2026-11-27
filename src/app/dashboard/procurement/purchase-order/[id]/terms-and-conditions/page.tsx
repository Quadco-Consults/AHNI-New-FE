"use client";

export const dynamic = "force-dynamic";
import TermsAndConditions from "@/features/procurement/components/purchase-order/[id]/TermsAndConditions";
import BackNavigation from "@/components/BackNavigation";

export default function PurchaseOrderTermsPage() {
  return (
    <div className="space-y-4">
      <BackNavigation />
      <TermsAndConditions />
    </div>
  );
}