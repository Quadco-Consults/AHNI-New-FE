"use client";

export const dynamic = "force-dynamic";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GRANTS_EMAIL, PublicCard, PublicLoading, PublicMessage } from "@/components/public/PublicShell";
import { errorMessage, fieldErrors, useCheckPasswordLink, useSetPassword } from "@/features/partner-portal/api";

const CONTACT = { label: "AHNi Contracts & Grants", email: GRANTS_EMAIL };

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
      <PublicMessage
        contact={CONTACT}
        title="This link is no longer valid"
        message="It has been used already or has expired. Ask for a new one below."
        action={{ label: "Get a new link", href: "/partner-portal/forgot-password" }}
      />
    );
  if (link.isLoading) return <PublicLoading />;
  if (save.isSuccess)
    return (
      <PublicMessage
        tone="success"
        title="Password set"
        message="You can now sign in to the partner portal."
        action={{ label: "Sign in", href: "/partner-portal/login" }}
      />
    );

  const errs = save.error ? fieldErrors(save.error) : {};
  const mismatch = pw2.length > 0 && pw !== pw2;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pw !== pw2) return;
    save.mutate({ uid, token, password: pw, password_confirm: pw2 });
  };

  return (
    <PublicCard className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold text-gray-900">Set your password</h1>
      <p className="mt-1 text-sm text-gray-600">
        Partner portal account for <strong>{link.data?.organisation}</strong> ({link.data?.email}).
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="pw">New password</Label>
          <Input id="pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
          <p className="text-xs text-gray-500">At least 8 characters; not only numbers, not a common password, and not like your e-mail.</p>
          {errs.password && <p className="text-xs text-red-600">{errs.password}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pw2">Repeat the password</Label>
          <Input id="pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
          {mismatch && <p className="text-xs text-red-600">The passwords do not match.</p>}
        </div>
        {save.isError && !errs.password && <p className="text-sm text-red-600">{errorMessage(save.error)}</p>}
        <Button type="submit" className="w-full" disabled={save.isPending || mismatch || !pw}>
          {save.isPending ? "Saving…" : "Set password"}
        </Button>
      </form>
    </PublicCard>
  );
}

export default function SetPasswordPage() {
  return (
    <Suspense>
      <SetPasswordForm />
    </Suspense>
  );
}
