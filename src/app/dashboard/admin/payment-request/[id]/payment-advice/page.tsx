import { redirect } from "next/navigation";

export async function generateStaticParams() {
  return [];
}

/** Old address of the payment request document; it is now .../form. */
export default async function PaymentAdviceRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/dashboard/admin/payment-request/${id}/form`);
}
