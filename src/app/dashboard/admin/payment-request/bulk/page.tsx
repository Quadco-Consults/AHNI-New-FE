"use client";

import { Loading } from "@/components/Loading";
import dynamic from "next/dynamic";
import FinanceAccessGuard from "@/features/admin/components/payment-request/FinanceAccessGuard";

const BulkPaymentComponent = dynamic(
  () => import("@/features/admin/components/payment-request/bulk-payment"),
  {
    ssr: false,
    loading: () => <Loading />,
  }
);

export default function BulkPaymentPage() {
  return (
    <FinanceAccessGuard featureName="Bulk Payment">
      <BulkPaymentComponent />
    </FinanceAccessGuard>
  );
}
