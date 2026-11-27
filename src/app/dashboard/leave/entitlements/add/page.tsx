import { Suspense } from 'react';
import { AddEntitlementPage } from '@/features/leave/pages/AddEntitlementPage';

export default function AddLeaveEntitlementRoute() {
  return (
    <Suspense fallback={null}>
      <AddEntitlementPage />
    </Suspense>
  );
}
