"use client";

import { useEffect } from "react";
import PublicBrandShell from "@/components/PublicBrandShell";
import { adoptTokenFromUrl } from "@/features/procurement/controllers/publicVendorRegistration";

export default function SupplierRegistrationLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => adoptTokenFromUrl(), []);
  return (
    <PublicBrandShell
      title="Supplier Registration"
      subtitle="Register your company with AHNi in five short steps. Our procurement team reviews every registration; once approved you receive your vendor portal login by email."
    >
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:p-8">{children}</div>
    </PublicBrandShell>
  );
}
