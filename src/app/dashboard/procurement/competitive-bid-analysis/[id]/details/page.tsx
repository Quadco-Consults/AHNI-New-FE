import { redirect } from "next/navigation";

// The CBA has one page: details, the analysis sheet and results links, the committee's work and the
// review / authorise / approve workflow (with the procurement manual's checks) are all there. This
// older page is kept only so bookmarks and earlier notifications still land on the CBA.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/dashboard/procurement/competitive-bid-analysis/${id}`);
}
