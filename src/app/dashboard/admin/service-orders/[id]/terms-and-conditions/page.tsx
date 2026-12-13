import TermsAndConditions from "@/features/procurement/components/service-order/[id]/TermsAndConditions";
import BackNavigation from "@/components/BackNavigation";

export default function ServiceOrderTermsPage() {
  return (
    <div className="space-y-4">
      <BackNavigation />
      <TermsAndConditions />
    </div>
  );
}
