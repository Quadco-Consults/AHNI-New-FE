import { redirect } from "next/navigation";

export async function generateStaticParams() {
  return [];
}

// This old address rendered an empty component and crashed ("Element type is invalid").
// The activity memo lives at /dashboard/procurement/activity-memo/<id>.
export default async function ActivityMemoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/dashboard/procurement/activity-memo/${id}`);
}
