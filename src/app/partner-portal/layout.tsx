"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { GRANTS_EMAIL, AHNI_NAME, PublicLoading } from "@/components/public/PublicShell";
import { PartnerSession } from "@/features/partner-portal/api";
import PartnerSidebar from "@/features/partner-portal/components/PartnerSidebar";
import { cn } from "@/lib/utils";

const OPEN_PAGES = ["/partner-portal/login", "/partner-portal/set-password", "/partner-portal/forgot-password"];

function Footer() {
  return (
    <footer className="border-t bg-white">
      <div className="mx-auto max-w-6xl px-4 py-6 text-center text-xs text-gray-500 sm:px-6">
        <p>
          &copy; {new Date().getFullYear()} {AHNI_NAME}. AHNi does not charge applicants any fee.
        </p>
        <p className="mt-1">
          Questions?{" "}
          <a href={`mailto:${GRANTS_EMAIL}`} className="text-primary hover:underline">
            {GRANTS_EMAIL}
          </a>
        </p>
      </div>
    </footer>
  );
}

export default function PartnerPortalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const qc = useQueryClient();
  const open = OPEN_PAGES.some((p) => pathname.startsWith(p));
  const [ready, setReady] = useState(open);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [who, setWho] = useState({ org: "", email: "" });

  useEffect(() => {
    document.title = "AHNi Partner Portal";
    if (open) {
      setReady(true);
      return;
    }
    if (!PartnerSession.isSignedIn()) {
      router.replace(`/partner-portal/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    const p = PartnerSession.profile();
    setWho({ org: p?.partner?.name || "", email: p?.email || "" });
    setReady(true);
  }, [open, pathname, router]);

  useEffect(() => setMobileNav(false), [pathname]);

  const signOut = () => {
    PartnerSession.clear();
    qc.removeQueries({ queryKey: ["partner"] });
    router.replace("/partner-portal/login");
  };

  // Sign-in, set-password and forgot-password pages: simple header, no navigation
  if (open)
    return (
      <div className="flex min-h-screen flex-col bg-gray-50">
        <header className="border-b bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/opportunities" className="flex items-center gap-3">
              <Image src="/imgs/logo.png" alt="AHNi" width={40} height={40} style={{ width: "auto", height: 40 }} />
              <div className="leading-tight">
                <p className="text-lg font-bold text-gray-900">AHNi Partner Portal</p>
                <p className="hidden text-xs text-gray-500 sm:block">Sub-grant applicants and sub-recipients</p>
              </div>
            </Link>
            <Link href="/opportunities" className="text-sm font-medium text-gray-700 hover:text-primary">
              Opportunities
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
        <Footer />
      </div>
    );

  if (!ready)
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <PublicLoading />
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Desktop sidebar */}
      <PartnerSidebar
        className="fixed left-0 top-0 z-40 hidden md:flex"
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        orgName={who.org}
        email={who.email}
        onSignOut={signOut}
      />

      {/* Mobile: top bar + slide-in sidebar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b bg-white px-4 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <img src="/imgs/logo.png" alt="AHNi" className="h-8" />
          <span className="text-sm font-bold text-gray-800">Partner Portal</span>
        </div>
        <button onClick={() => setMobileNav(true)} className="rounded-md p-2 hover:bg-gray-100" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
      </div>
      {mobileNav && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMobileNav(false)} />
          <PartnerSidebar
            className="relative"
            collapsed={false}
            orgName={who.org}
            email={who.email}
            onSignOut={signOut}
            onNavigate={() => setMobileNav(false)}
          />
        </div>
      )}

      <div className={cn("flex min-h-screen flex-col transition-all duration-300", collapsed ? "md:ml-20" : "md:ml-64")}>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
