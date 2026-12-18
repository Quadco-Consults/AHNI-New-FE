"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PublicLoading } from "@/components/public/PublicShell";
import AuthSplitLayout, { authButtonClass, authInputClass } from "@/components/auth/AuthSplitLayout";
import { errorMessage, fieldErrors, useCheckPasswordLink, useSetPassword } from "@/features/partner-portal/api";

function SetPasswordForm() {
  const params = useSearchParams();
  const uid = params?.get("uid") ?? null;
  const token = params?.get("token") ?? null;
  const link = useCheckPasswordLink(uid, token);
  const save = useSetPassword();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");

  if (!uid || !token || link.isError)
    return (
      <AuthSplitLayout title="Link no longer valid">
        <div className="space-y-4 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-gray-300" />
          <p className="text-[#667185]">It has been used already or has expired. Ask for a new one.</p>
          <Button asChild className={authButtonClass}>
            <Link href="/partner-portal/forgot-password">Get a new link</Link>
          </Button>
        </div>
      </AuthSplitLayout>
    );
  if (link.isLoading)
    return (
      <AuthSplitLayout title="Set your password">
        <PublicLoading />
      </AuthSplitLayout>
    );
  if (save.isSuccess)
    return (
      <AuthSplitLayout title="Password set">
        <div className="space-y-4 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
          <p className="text-[#667185]">You can now sign in to the partner portal.</p>
          <Button asChild className={authButtonClass}>
            <Link href="/partner-portal/login">Sign in</Link>
          </Button>
        </div>
      </AuthSplitLayout>
    );

  const errs = save.error ? fieldErrors(save.error) : {};
  const mismatch = pw2.length > 0 && pw !== pw2;
  return (
    <AuthSplitLayout
      title="Set your password"
      subtitle={
        <>
          Partner portal account for <strong>{link.data?.organisation}</strong> ({link.data?.email})
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (pw === pw2) save.mutate({ uid, token, password: pw, password_confirm: pw2 });
        }}
        className="space-y-8"
      >
        <div className="space-y-1.5">
          <Label htmlFor="pw">
            New password <span className="text-red-600">*</span>
          </Label>
          <Input id="pw" type="password" autoComplete="new-password" placeholder="Enter password" className={authInputClass} value={pw} onChange={(e) => setPw(e.target.value)} required />
          <p className="text-xs text-gray-500">At least 8 characters; not only numbers, not a common password, and not like your e-mail.</p>
          {errs.password && <p className="text-xs text-red-600">{errs.password}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pw2">
            Repeat the password <span className="text-red-600">*</span>
          </Label>
          <Input id="pw2" type="password" autoComplete="new-password" placeholder="Repeat password" className={authInputClass} value={pw2} onChange={(e) => setPw2(e.target.value)} required />
          {mismatch && <p className="text-xs text-red-600">The passwords do not match.</p>}
        </div>
        {save.isError && !errs.password && <p className="text-sm text-red-600">{errorMessage(save.error)}</p>}
        <Button type="submit" className={authButtonClass} disabled={save.isPending || mismatch || !pw}>
          {save.isPending ? "Saving…" : "Set password"}
        </Button>
      </form>
    </AuthSplitLayout>
  );
}

export default function SetPasswordPage() {
  return (
    <Suspense>
      <SetPasswordForm />
    </Suspense>
  );
}
