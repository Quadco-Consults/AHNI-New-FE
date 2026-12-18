"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage, fieldErrors, useChangePassword, usePartnerMe, useUpdatePartnerMe } from "@/features/partner-portal/api";
import { Loaded, PageHeader, Panel } from "@/features/partner-portal/components/ui";

function DetailsForm() {
  const q = usePartnerMe();
  const update = useUpdatePartnerMe();
  const [v, setV] = useState({ contact_name: "", contact_designation: "", phone: "", address: "", city: "", state: "", website: "" });

  useEffect(() => {
    if (!q.data) return;
    const p = q.data.partner;
    setV({
      contact_name: q.data.contact_name || "",
      contact_designation: q.data.contact_designation || "",
      phone: p.phone || "",
      address: p.address || "",
      city: p.city || "",
      state: p.state || "",
      website: p.website || "",
    });
  }, [q.data]);

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  return (
    <Loaded q={q}>
      {(me) => (
        <Panel title="Organisation and contact">
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              update.mutate(
                {
                  contact_name: v.contact_name,
                  contact_designation: v.contact_designation,
                  partner: { phone: v.phone, address: v.address, city: v.city, state: v.state, website: v.website },
                },
                { onSuccess: () => toast.success("Details saved."), onError: (er) => toast.error(errorMessage(er)) }
              );
            }}
          >
            <div className="space-y-1.5">
              <Label>Organisation</Label>
              <Input value={me.partner.name} disabled />
            </div>
            <div className="space-y-1.5">
              <Label>Sign-in e-mail</Label>
              <Input value={me.email} disabled />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cn">Contact person</Label>
              <Input id="cn" value={v.contact_name} onChange={set("contact_name")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cd">Designation</Label>
              <Input id="cd" value={v.contact_designation} onChange={set("contact_designation")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ph">Phone</Label>
              <Input id="ph" value={v.phone} maxLength={15} onChange={set("phone")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="web">Website</Label>
              <Input id="web" value={v.website} onChange={set("website")} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ad">Address</Label>
              <Textarea id="ad" rows={2} value={v.address} onChange={set("address")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ct">City</Label>
              <Input id="ct" value={v.city} onChange={set("city")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="st">State</Label>
              <Input id="st" value={v.state} onChange={set("state")} />
            </div>
            <p className="text-xs text-gray-500 sm:col-span-2">
              To change the organisation&apos;s name or sign-in e-mail, write to grants@ahnigeria.org.
            </p>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={update.isPending}>
                {update.isPending ? "Saving…" : "Save details"}
              </Button>
            </div>
          </form>
        </Panel>
      )}
    </Loaded>
  );
}

function PasswordForm() {
  const change = useChangePassword();
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const errs = change.error ? fieldErrors(change.error) : {};
  return (
    <Panel title="Change password">
      <form
        className="max-w-sm space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (pw !== pw2) return;
          change.mutate(
            { current_password: cur, new_password: pw },
            {
              onSuccess: () => {
                toast.success("Password changed.");
                setCur("");
                setPw("");
                setPw2("");
              },
            }
          );
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="cur">Current password</Label>
          <Input id="cur" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required />
          {errs.current_password && <p className="text-xs text-red-600">{errs.current_password}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="npw">New password</Label>
          <Input id="npw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
          {errs.new_password && <p className="text-xs text-red-600">{errs.new_password}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="npw2">Repeat the new password</Label>
          <Input id="npw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
          {pw2 && pw !== pw2 && <p className="text-xs text-red-600">The passwords do not match.</p>}
        </div>
        <Button type="submit" disabled={change.isPending || !cur || !pw || pw !== pw2}>
          {change.isPending ? "Saving…" : "Change password"}
        </Button>
      </form>
    </Panel>
  );
}

export default function PartnerAccountPage() {
  return (
    <>
      <PageHeader title="Account" />
      <div className="space-y-6">
        <DetailsForm />
        <PasswordForm />
      </div>
    </>
  );
}
