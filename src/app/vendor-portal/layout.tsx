"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { VendorAuthUtils } from "@/features/vendor-portal/controllers/vendorAuthController";
import { LoadingSpinner } from "@/components/Loading";
import VendorSidebar from "@/components/VendorSidebar";
import VendorHeader from "@/components/VendorHeader";
import Footer from "@/components/Footer";
import TemporaryPasswordBanner from "@/features/vendor-portal/components/TemporaryPasswordBanner";
import { cn } from "@/lib/utils";
import { useSessionManager } from "@/hooks/useSessionManager";
import { toast } from "sonner";

import "@/features/vendor-portal/controllers/devTestingHelper";
import "@/features/vendor-portal/utils/vendorLookup";

interface VendorPortalLayoutProps {
  children: React.ReactNode;
}

export default function VendorPortalLayout({ children }: VendorPortalLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarWidth, setSidebarWidth] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Session manager for activity-based token refresh and idle timeout
  useSessionManager({
    enabled: pathname !== "/vendor-portal/login" && VendorAuthUtils.isVendorAuthenticated(),
    idleTimeoutMs: 10 * 60 * 1000, // 10 minutes idle timeout
    refreshIntervalMs: 5 * 60 * 1000, // Refresh token every 5 minutes while active
    onSessionExpired: () => {
      toast.error("Your session has expired due to inactivity. Please log in again.");
    },
    onTokenRefreshed: () => {
      console.log("Vendor session extended due to activity");
    },
  });

  useEffect(() => {
    // Set page title
    document.title = "AHNi Vendor Portal";

    // Skip auth check for login page
    if (pathname === "/vendor-portal/login") {
      setIsAuthLoading(false);
      return;
    }

    // Check if vendor is authenticated with a small delay to allow token storage after login
    const checkAuth = () => {
      setTimeout(() => {
        if (!VendorAuthUtils.isVendorAuthenticated()) {
          console.log('Layout: No vendor token found, redirecting to login');
          router.push("/vendor-portal/login");
        } else {
          console.log('Layout: Vendor authenticated, allowing access');
          setIsAuthLoading(false);
        }
      }, 150); // Small delay to allow login success callback to store token
    };

    checkAuth();
  }, [router, pathname]);

  // Don't render auth protection for login page
  if (pathname === "/vendor-portal/login") {
    return <>{children}</>;
  }

  // Show loading while checking authentication
  if (isAuthLoading || !VendorAuthUtils.isVendorAuthenticated()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <LoadingSpinner />
          <p className="mt-4 text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div
        className={cn(
          "hidden lg:block transition-all duration-300 print:hidden",
          sidebarWidth ? "w-16" : "w-64"
        )}
      >
        <VendorSidebar
          setSidebarWidth={setSidebarWidth}
          sidebarWidth={sidebarWidth}
        />
      </div>

      {/* Main Content */}
      <div className={cn(
        "flex-1 transition-all duration-300",
        sidebarWidth ? "lg:ml-0" : "lg:ml-0"
      )}>
        {/* Header */}
        <div className="print:hidden"><VendorHeader sidebarWidth={sidebarWidth} /></div>

        {/* Page Content */}
        <main className="pt-16 print:pt-0">
          <div className="p-6 print:p-0">
            <div className="print:hidden"><TemporaryPasswordBanner /></div>
            {children}
          </div>
        </main>

        {/* Footer */}
        <div className="print:hidden"><Footer /></div>
      </div>

      {/* Mobile sidebar overlay */}
      <div className="lg:hidden">
        {/* Add mobile sidebar implementation if needed */}
      </div>
    </div>
  );
}