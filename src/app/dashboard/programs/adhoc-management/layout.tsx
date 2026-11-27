'use client';

import MovedPrefixRedirect from '@/components/redirects/MovedPrefixRedirect';

// The ad hoc staff process belongs to HR; these screens moved under /dashboard/hr/adhoc.
export default function MovedLayout() {
  return <MovedPrefixRedirect from="/dashboard/programs/adhoc-management" to="/dashboard/hr/adhoc/adverts" />;
}
