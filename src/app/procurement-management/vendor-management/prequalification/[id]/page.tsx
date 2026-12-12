import { redirect } from "next/navigation";

// Old address of the supplier profile: it rendered the staff page outside the dashboard (and, signed out,
// tried the public registration API). The profile lives under the dashboard.
export default async function OldPrequalificationDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/dashboard/procurement/vendor-management/prequalification/${id}`);
}
