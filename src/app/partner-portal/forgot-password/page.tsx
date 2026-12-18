"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PublicCard, PublicMessage } from "@/components/public/PublicShell";
import { errorMessage, useForgotPassword } from "@/features/partner-portal/api";

export default function ForgotPasswordPage() {
  const send = useForgotPassword();
  const [email, setEmail] = useState("");

  if (send.isSuccess)
    return (
      <PublicMessage
        tone="success"
        title="Check your e-mail"
        message={`If ${email} has a partner portal account, we've sent it a link to set a new password. The link can be used once.`}
        action={{ label: "Back to sign in", href: "/partner-portal/login" }}
      />
    );

  return (
    <PublicCard className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold text-gray-900">Set a new password</h1>
      <p className="mt-1 text-sm text-gray-600">
        Enter your organisation&apos;s e-mail. We&apos;ll send a link to choose a new password. Use this too if your first
        set-up link has expired.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send.mutate(email.trim());
        }}
        className="mt-6 space-y-4"
      >
        <div className="space-y-1.5">
          <Label htmlFor="email">Organisation e-mail</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        {send.isError && <p className="text-sm text-red-600">{errorMessage(send.error)}</p>}
        <Button type="submit" className="w-full" disabled={send.isPending}>
          {send.isPending ? "Sending…" : "Send link"}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm">
        <Link href="/partner-portal/login" className="text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </PublicCard>
  );
}
