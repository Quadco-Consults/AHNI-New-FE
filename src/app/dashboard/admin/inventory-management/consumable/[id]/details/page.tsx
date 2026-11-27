import ConsumableDetails from "@/features/admin/components/inventory-management/ConsumableDetails";
import BackNavigation from "@/components/BackNavigation";


export async function generateStaticParams() {
  // Return empty array to generate no static pages by default
  // Pages will be generated on-demand in development
  return [];
}
export default function ConsumableDetailsPage() {
  return (
    <div className="space-y-4">
      <BackNavigation />
      <ConsumableDetails />
    </div>
  );
}