"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthSplitLayout, { authButtonClass, authInputClass } from "@/components/auth/AuthSplitLayout";
import { errorMessage, usePartnerLogin } from "@/features/partner-portal/api";

function safeNext(next: string | null) {
  return next && next.startsWith("/partner-portal/") && !next.startsWith("/partner-portal/login") ? next : "/partner-portal/dashboard";
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const login = usePartnerLogin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    login.mutate({ email: email.trim(), password }, { onSuccess: () => router.replace(safeNext(params?.get("next") ?? null)) });
  };

  return (
    <AuthSplitLayout
      title="Partner Portal"
      subtitle="Sign in with your organisation's e-mail"
      footer={
        <>
          No account yet? Your organisation gets one when it first applies for a sub-grant.{" "}
          <Link href="/opportunities" className="font-medium text-primary hover:underline">
            See open sub-grants
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-8">
        <div className="space-y-1.5">
          <Label htmlFor="email">
            Organisation e-mail <span className="text-red-600">*</span>
          </Label>
          <Input id="email" type="email" autoComplete="email" placeholder="Enter email" className={authInputClass} value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <div className="space-y-1.5">
            <Label htmlFor="password">
              Password <span className="text-red-600">*</span>
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter password"
              className={authInputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="mt-3 flex justify-end">
            <Link href="/partner-portal/forgot-password" className="font-medium text-primary">
              Forgot Password ?
            </Link>
          </div>
        </div>
        {login.isError && <p className="text-sm text-red-600">{errorMessage(login.error, "Could not sign in. Try again.")}</p>}
        <Button type="submit" className={authButtonClass} disabled={login.isPending}>
          {login.isPending ? "Signing in…" : "Login"}
        </Button>
      </form>
    </AuthSplitLayout>
  );
}

export default function PartnerLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
