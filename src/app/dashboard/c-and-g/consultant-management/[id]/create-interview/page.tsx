import { redirect } from "next/navigation";

// An older copy of this screen, linked from nowhere: it opens the page in use.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/dashboard/c-and-g/consultancy/${id}/create-interview`);
}
