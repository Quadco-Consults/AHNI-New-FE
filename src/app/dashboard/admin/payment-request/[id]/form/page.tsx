import PaymentAdvice from "@/features/admin/components/payment-request/payment-advice";

export async function generateStaticParams() {
  return [];
}

/** AHNi Payment Request Form, with the supporting documents that follow it. */
export default function PaymentRequestFormPage() {
  return <PaymentAdvice />;
}
