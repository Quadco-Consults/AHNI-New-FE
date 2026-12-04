'use client';

import { useParams } from 'next/navigation';
import PersonnelActionDetailPage from '@/features/hr/components/policy-records/PersonnelActionDetailPage';

export default function Page() {
  const params = useParams<{ id: string }>();
  return (
    <div className="md:pr-12 pb-16">
      <PersonnelActionDetailPage id={String(params?.id ?? '')} />
    </div>
  );
}
