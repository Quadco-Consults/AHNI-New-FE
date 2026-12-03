"use client";

import Link from "next/link";
import { useEffect } from "react";
import { CheckCircle2 } from "lucide-react";
import { publicVendorRegistration } from "@/features/procurement/controllers/publicVendorRegistration";

export default function RegistrationSubmittedPage() {
  // The registration is with AHNi now; it can no longer be changed from this tab.
  useEffect(() => publicVendorRegistration.finish(), []);

  return (
    <div className="mx-auto max-w-xl py-8 text-center">
      <CheckCircle2 className="mx-auto h-14 w-14 text-green-600" />
      <h2 className="mt-4 text-2xl font-semibold text-gray-900">Registration submitted</h2>
      <p className="mt-3 text-gray-600">
        Thank you. AHNi&apos;s procurement team will review your registration and documents. If your company is
        approved, you will receive an email with your vendor portal login details.
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/eoi" className="rounded-md border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50">
          View other opportunities
        </Link>
        <Link href="/vendor-portal/login" className="rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-primary/90">
          Go to the vendor portal
        </Link>
      </div>
    </div>
  );
}
