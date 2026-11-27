import { Suspense } from 'react';
import { EmployeeEntitlementsPage } from '@/features/leave/pages/EmployeeEntitlementsPage';

export default function LeaveEntitlementsRoute() {
  return (
    <Suspense fallback={null}>
      <EmployeeEntitlementsPage />
    </Suspense>
  );
}
