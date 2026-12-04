"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDepartmentFeatures } from "@/hooks/useDepartmentFeatures";
import { useUnifiedPermissions } from "@/hooks/useUnifiedPermissions";

/**
 * Bulk payments and deduction settings are finance tools. Only finance staff,
 * admins and superusers may use them; ordinary staff only raise payment requests.
 */
export function useCanManageFinancePayments() {
  const { canAccessFinanceFeatures } = useDepartmentFeatures();
  const { isAdmin, isLoading, user } = useUnifiedPermissions();
  const allowed =
    !!canAccessFinanceFeatures || !!isAdmin || !!user?.is_superuser;
  return { allowed, isLoading: !!isLoading && !allowed };
}

interface FinanceAccessGuardProps {
  children: ReactNode;
  featureName: string;
}

export default function FinanceAccessGuard({
  children,
  featureName,
}: FinanceAccessGuardProps) {
  const { allowed, isLoading } = useCanManageFinancePayments();

  if (isLoading) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        Checking access...
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="max-w-xl mx-auto mt-16 p-8 text-center border rounded-lg bg-white">
        <ShieldAlert className="w-10 h-10 mx-auto text-amber-500 mb-3" />
        <h2 className="text-lg font-semibold mb-1">Access restricted</h2>
        <p className="text-sm text-muted-foreground mb-4">
          {featureName} is available to Finance staff and administrators only.
          You can still raise and track your own payment requests.
        </p>
        <Link href="/dashboard/admin/payment-request">
          <Button variant="outline">Back to Payment Requests</Button>
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
