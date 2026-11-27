import AdhocInterviewScoreForm from "@/features/programs/components/adhoc-management/AdhocInterviewScoreForm";


export async function generateStaticParams() {
  // Return empty array to generate no static pages by default
  // Pages will be generated on-demand in development
  return [];
}
export default function AdhocApplicantInterviewPage() {
  return <AdhocInterviewScoreForm />;
}