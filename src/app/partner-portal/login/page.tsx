"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PublicCard } from "@/components/public/PublicShell";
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
    <PublicCard className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold text-gray-900">Sign in</h1>
      <p className="mt-1 text-sm text-gray-600">For organisations that have applied for an AHNi sub-grant.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Organisation e-mail</Label>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/partner-portal/forgot-password" className="text-xs text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {login.isError && <p className="text-sm text-red-600">{errorMessage(login.error, "Could not sign in. Try again.")}</p>}
        <Button type="submit" className="w-full" disabled={login.isPending}>
          {login.isPending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <div className="mt-6 border-t pt-4 text-sm text-gray-600">
        No account yet? Your organisation gets one when it first applies for a sub-grant.{" "}
        <Link href="/opportunities" className="font-medium text-primary hover:underline">
          See open sub-grants
        </Link>
        .
      </div>
    </PublicCard>
  );
}

export default function PartnerLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
