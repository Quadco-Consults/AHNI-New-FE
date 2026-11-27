'use client';

import { usePathname } from 'next/navigation';
import MovedPrefixRedirect from '@/components/redirects/MovedPrefixRedirect';

// The ad hoc contract screens moved under /dashboard/hr/adhoc.
export default function MovedLayout() {
  const p = usePathname() || '';
  const map: [string, string][] = [
    ['/dashboard/programs/adhoc/adhoc-acceptance', '/dashboard/hr/adhoc/acceptance'],
    ['/dashboard/programs/adhoc/contract-recipients', '/dashboard/hr/adhoc/contract-recipients'],
    ['/dashboard/programs/adhoc/accepted-contracts', '/dashboard/hr/adhoc/accepted-contracts'],
  ];
  const [from, to] = map.find(([f]) => p.startsWith(f)) ?? ['/dashboard/programs/adhoc', '/dashboard/hr/adhoc/adverts'];
  return <MovedPrefixRedirect from={from} to={to} />;
}
