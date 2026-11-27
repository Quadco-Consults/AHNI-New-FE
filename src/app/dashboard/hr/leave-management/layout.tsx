'use client';

import LegacyRedirect from '@/components/redirects/LegacyRedirect';

// The old leave screens were replaced by /dashboard/leave.
export default function OldLeaveLayout() {
  return (
    <LegacyRedirect
      fallback="/dashboard/leave"
      map={[
        [/\/apply|\/create/, '/dashboard/leave/apply'],
        [/\/assign-leave|\/assignment/, '/dashboard/leave/assign'],
        [/\/leave-list/, '/dashboard/leave/list'],
        [/\/entitlements/, '/dashboard/leave/entitlements'],
        [/\/configuration|\/leave-types|\/holidays|\/policies|\/workflows/, '/dashboard/leave/configure'],
      ]}
    />
  );
}
