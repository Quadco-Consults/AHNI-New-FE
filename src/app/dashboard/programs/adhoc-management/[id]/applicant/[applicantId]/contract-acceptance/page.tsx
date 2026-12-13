import { redirect } from "next/navigation";

// An older copy of C&G's consultant contract page, linked from nowhere: it looked the ad hoc applicant up
// among consultancy applicants and said no contract had been issued. It opens the ad hoc contract page.
export default async function Page({ params }: { params: Promise<{ applicantId: string }> }) {
  const { applicantId } = await params;
  redirect(`/dashboard/hr/adhoc/acceptance/applicant/${applicantId}`);
}
