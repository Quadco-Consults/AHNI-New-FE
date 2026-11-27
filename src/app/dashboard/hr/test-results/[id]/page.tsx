import TestResultDetailPage from "@/features/hr/components/aptitude-tests/TestResultDetailPage";

interface TestResultPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function TestResultPage({ params }: TestResultPageProps) {
  const { id } = await params;
  return <TestResultDetailPage resultId={id} />;
}
