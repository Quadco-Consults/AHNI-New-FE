import { Suspense } from 'react';
import { LeaveConfigurePage } from '@/features/leave/pages/LeaveConfigurePage';

export default function LeaveConfigureRoute() {
  return (
    <Suspense fallback={null}>
      <LeaveConfigurePage />
    </Suspense>
  );
}
