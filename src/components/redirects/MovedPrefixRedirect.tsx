'use client';

/**
 * A section moved to a new address. Keeps the rest of the path (ids, sub-pages) and the query,
 * e.g. /dashboard/adhoc-requisition/<id> -> /dashboard/hr/adhoc/requisitions/<id>.
 */
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

export default function MovedPrefixRedirect({ from, to }: { from: string; to: string }) {
  const pathname = usePathname() || '';
  const router = useRouter();
  const rest = pathname.startsWith(from) ? pathname.slice(from.length) : '';
  const target = to + rest + (typeof window !== 'undefined' ? window.location.search : '');

  useEffect(() => {
    router.replace(target);
  }, [router, target]);

  return <div className="p-6 text-sm text-gray-500">This screen has moved to HR. Opening it…</div>;
}
