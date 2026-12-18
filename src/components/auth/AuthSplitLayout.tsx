"use client";

/**
 * The AHNi sign-in look used across the system (staff, vendor, consultant and partner portals): a Home
 * button, the logo and a card on the left over AHNi pink, and the photo panel with AHNi's line on the right.
 * Mirrors features/auth/components/Login.tsx + forms/LoginForm.tsx.
 */
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Home } from "lucide-react";
import Card from "@/components/Card";
import { Button } from "@/components/ui/button";

export const authInputClass = "h-auto border-primary px-4 py-3.5 text-base";
export const authButtonClass = "w-full rounded-full";

export default function AuthSplitLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  /** Small print under the card (e.g. "No account yet?") */
  footer?: ReactNode;
}) {
  const router = useRouter();
  return (
    <div className="relative flex h-screen flex-1">
      <div className="absolute left-6 top-6 z-50">
        <Button
          type="button"
          variant="outline"
          size="default"
          onClick={() => router.push("/")}
          className="flex items-center gap-2 border-gray-300 px-6 py-2 text-gray-600 hover:border-primary hover:text-primary"
        >
          <Home className="h-5 w-5" />
          Home
        </Button>
      </div>
      <div className="flex w-full bg-[#FEF2F2]">
        <div className="flex w-full flex-1 items-center justify-center overflow-y-auto px-6 py-16">
          <div className="w-full max-w-[500px]">
            <img src="/imgs/logo.png" alt="AHNi" className="mx-auto w-[130px]" />
            <Card className="mt-10 flex max-w-[500px] flex-col items-center gap-y-10 py-10">
              <div>
                <h1 className="text-center text-2xl font-bold">{title}</h1>
                {subtitle && <p className="mt-1 text-center text-[#667185]">{subtitle}</p>}
              </div>
              <div className="self-stretch">{children}</div>
            </Card>
            {footer && <div className="mt-6 text-center text-sm text-[#667185]">{footer}</div>}
          </div>
        </div>
        <div className="hidden bg-[#161630B2] bg-[url('/img/login.jpeg')] bg-opacity-100 bg-blend-overlay md:flex md:flex-1 md:items-center md:justify-center">
          <div className="text-center text-xl font-bold text-white">
            Providing solutions that are essential to the <br />
            advancement of human development in communities we <br /> serve
          </div>
        </div>
      </div>
    </div>
  );
}
