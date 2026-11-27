'use client';

import { useParams } from 'next/navigation';
import ReviewDetailPage from '@/features/performance/pages/ReviewDetailPage';

export default function Page() {
  const id = (useParams<{ id: string }>()?.id ?? '') as string;
  return <ReviewDetailPage id={id} />;
}
