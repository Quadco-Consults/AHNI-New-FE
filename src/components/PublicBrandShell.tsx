"use client";

import Link from "next/link";
import { Barlow } from "next/font/google";

// Matches ahnigeria.org: Barlow type, coral accent, navy text, aubergine bars.
const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const AHNI_BRAND = {
  accent: "#FD4A36",
  navy: "#0C2957",
  aubergine: "#201630",
};

/**
 * AHNi frame for public pages (opportunities, EOIs, supplier registration):
 * the same top bar, logo header and footer as ahnigeria.org.
 */
export default function PublicBrandShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className={`${barlow.className} flex min-h-screen flex-col bg-gray-50 text-[#0C2957]`}>
      <div className="bg-[#201630] text-white">
        <div className="mx-auto flex h-10 max-w-6xl items-center justify-between px-4 text-sm">
          <span className="font-medium">Welcome to AHNi</span>
          <span className="hidden sm:inline">Integrated Local Solutions. Lasting Impact</span>
        </div>
      </div>

      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center" aria-label="AHNi home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/imgs/logo.png" alt="AHNi - Achieving Health Nigeria Initiative" className="h-12 w-auto" />
          </Link>
          <nav className="flex items-center gap-1 text-[15px] font-semibold">
            <Link href="/eoi" className="rounded-md px-3 py-2 hover:text-[#FD4A36]">
              Opportunities
            </Link>
            <a href="https://ahnigeria.org" className="hidden rounded-md px-3 py-2 hover:text-[#FD4A36] sm:inline">
              About AHNi
            </a>
            <Link
              href="/vendor-portal/login"
              className="ml-2 rounded-full bg-[#FD4A36] px-5 py-2.5 text-white hover:bg-[#e63d2a]"
            >
              Vendor Portal
            </Link>
          </nav>
        </div>
      </header>

      {(title || subtitle) && (
        <section className="bg-[#201630] text-white">
          <div className="mx-auto max-w-6xl px-4 py-10">
            <p className="text-sm uppercase tracking-wider text-[#FD4A36]">Achieving Health Nigeria Initiative</p>
            {title && <h1 className="mt-2 text-3xl font-bold uppercase md:text-4xl">{title}</h1>}
            {subtitle && <p className="mt-3 max-w-3xl text-gray-300">{subtitle}</p>}
          </div>
        </section>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>

      <footer className="bg-[#201630] text-gray-300">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm md:flex-row">
          <span>© {new Date().getFullYear()} AHNi | Achieving Health Nigeria Initiative. All Rights Reserved.</span>
          <a href="https://ahnigeria.org" className="hover:text-white">
            ahnigeria.org
          </a>
        </div>
      </footer>
    </div>
  );
}
