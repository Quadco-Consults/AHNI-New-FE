import ApprovalStatus from "@/features/programs/components/plan/ssp/[id]/ApprovalStatus";
import BackNavigation from "@/components/BackNavigation";


export async function generateStaticParams() {
  // Return empty array to generate no static pages by default
  // Pages will be generated on-demand in development
  return [];
}
export default function SSPApprovalStatusPage() {
  return (
    <div className="space-y-4">
      <BackNavigation />
      <ApprovalStatus />
    </div>
  );
}