import { redirect } from "next/navigation";

// An older copy of this screen, linked from nowhere: it opens the page in use.
export default async function Page({ params }: { params: Promise<{ id: string; applicantId: string }> }) {
  const { id,applicantId } = await params;
  redirect(`/dashboard/c-and-g/consultancy/${id}/applicant/${applicantId}/interview`);
}
