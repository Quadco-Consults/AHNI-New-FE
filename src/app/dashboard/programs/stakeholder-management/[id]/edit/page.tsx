import EditStakeholderMapping from "@/features/programs/components/stakeholder-management/analysis-mapping";
import BackNavigation from "@/components/BackNavigation";


export async function generateStaticParams() {
  // Return empty array to generate no static pages by default
  // Pages will be generated on-demand in development
  return [];
}
export default function EditStakeholderMappingPage() {
  return (
    <div className="space-y-4">
      <BackNavigation />
      <EditStakeholderMapping />
    </div>
  );
}