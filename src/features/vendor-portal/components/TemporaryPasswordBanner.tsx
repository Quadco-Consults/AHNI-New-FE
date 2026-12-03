"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useVendorProfile } from "@/features/vendor-portal/controllers/vendorAuthController";

/**
 * Shown on every vendor portal page while the supplier is still using the temporary
 * password AHNi emailed them. It goes away once they set their own in Settings > Security.
 */
export default function TemporaryPasswordBanner() {
  const pathname = usePathname();
  const { data: profile } = useVendorProfile();
  if (!(profile as any)?.must_change_password) return null;
  const onSettings = pathname?.startsWith("/vendor-portal/settings");

  return (
    <div role="alert" className="mb-6 flex flex-col gap-3 rounded-lg border-l-4 border-[#FD4A36] bg-[#fff4f2] px-4 py-3 text-[#0C2957] sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold">Please set your own password</p>
        <p className="text-sm">
          You are signed in with the temporary password AHNi emailed to you. Choose a new password to keep your account secure.
        </p>
      </div>
      {!onSettings && (
        <Link
          href="/vendor-portal/settings?tab=security"
          className="shrink-0 rounded-full bg-[#FD4A36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e63d2a]"
        >
          Change password
        </Link>
      )}
    </div>
  );
}
