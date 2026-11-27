'use client';

/**
 * Old HR screens (hr/leave-management, hr/timesheet-management) were replaced by
 * /dashboard/leave and /dashboard/time-management. Their layouts render this, so
 * bookmarks and old links land on the new screens instead.
 */
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

export default function LegacyRedirect({ map, fallback }: { map: [RegExp, string][]; fallback: string }) {
  const pathname = usePathname() || '';
  const router = useRouter();
  const target = map.find(([re]) => re.test(pathname))?.[1] ?? fallback;

  useEffect(() => {
    router.replace(target);
  }, [router, target]);

  return <div className="p-6 text-sm text-gray-500">This screen has moved. Opening the new one…</div>;
}
