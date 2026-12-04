"use client";

import { Loading } from "@/components/Loading";
import dynamic from "next/dynamic";
import FinanceAccessGuard from "@/features/admin/components/payment-request/FinanceAccessGuard";

const DeductionSettingsHome = dynamic(
  () => import("@/features/admin/components/deduction-settings"),
  {
    ssr: false,
    loading: () => <Loading />,
  }
);

export default function DeductionSettingsPage() {
  return (
    <FinanceAccessGuard featureName="Deduction Settings">
      <DeductionSettingsHome />
    </FinanceAccessGuard>
  );
}
