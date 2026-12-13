import { redirect } from "next/navigation";

// An older copy on no menu and linked from nowhere: it opens the page in use.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/dashboard/c-and-g/consultancy-report/${id}`);
}
