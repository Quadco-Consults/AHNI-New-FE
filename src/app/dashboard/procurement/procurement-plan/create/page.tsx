import { redirect } from "next/navigation";

// Procurement plans are added by uploading AHNi's plan template from the list
// (New Procurement Plan > Upload Procurement plan). The old step form was never finished.
export default function ProcurementPlanCreatePage() {
  redirect("/dashboard/procurement/procurement-plan");
}
