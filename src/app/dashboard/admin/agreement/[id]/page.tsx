import { redirect } from "next/navigation";

// Agreements are kept by Contracts & Grants; Admin sees them read-only on C&G's agreement page (this page
// was an empty stub).
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/dashboard/c-and-g/agreements/${id}/view?readonly=true`);
}
