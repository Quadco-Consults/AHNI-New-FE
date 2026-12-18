"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthSplitLayout, { authButtonClass, authInputClass } from "@/components/auth/AuthSplitLayout";
import { errorMessage, useForgotPassword } from "@/features/partner-portal/api";

export default function ForgotPasswordPage() {
  const send = useForgotPassword();
  const [email, setEmail] = useState("");
  const back = (
    <Link href="/partner-portal/login" className="font-medium text-primary hover:underline">
      Back to sign in
    </Link>
  );

  if (send.isSuccess)
    return (
      <AuthSplitLayout title="Check your e-mail" footer={back}>
        <div className="space-y-3 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
          <p className="text-[#667185]">
            If {email} has a partner portal account, we&apos;ve sent it a link to set a new password. The link can be used once.
          </p>
        </div>
      </AuthSplitLayout>
    );

  return (
    <AuthSplitLayout
      title="Forgot Password"
      subtitle="Enter your organisation's e-mail and we'll send a link to set a new password. Use this too if your set-up link has expired."
      footer={back}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send.mutate(email.trim());
        }}
        className="space-y-8"
      >
        <div className="space-y-1.5">
          <Label htmlFor="email">
            Organisation e-mail <span className="text-red-600">*</span>
          </Label>
          <Input id="email" type="email" placeholder="Enter email" className={authInputClass} value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        {send.isError && <p className="text-sm text-red-600">{errorMessage(send.error)}</p>}
        <Button type="submit" className={authButtonClass} disabled={send.isPending}>
          {send.isPending ? "Sending…" : "Send link"}
        </Button>
      </form>
    </AuthSplitLayout>
  );
}
