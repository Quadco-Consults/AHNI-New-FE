"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GRANTS_EMAIL, PublicCard, PublicLoading, PublicMessage, PublicShell } from "@/components/public/PublicShell";
import { errorMessage, fieldErrors, PartnerSession, usePublicAdvert, usePublicApply } from "@/features/partner-portal/api";
import AdvertSummary from "@/features/partner-portal/components/AdvertSummary";
import SubGrantApplicationForm from "@/features/partner-portal/components/SubGrantApplicationForm";

const CG_CONTACT = { label: "AHNi Contracts & Grants", email: GRANTS_EMAIL };

const LINKS = [
  { href: "/opportunities", label: "Opportunities" },
  { href: "/partner-portal/login", label: "Partner portal" },
];

export default function SubGrantAdvertPage() {
  const id = (useParams<{ id: string }>()?.id ?? "") as string;
  const { data: advert, isLoading, isError } = usePublicAdvert(id);
  const apply = usePublicApply(id);
  const [done, setDone] = useState<{ email: string; reference: string } | null>(null);
  const [formError, setFormError] = useState("");
  const [accountExists, setAccountExists] = useState(false);
  const portalApply = `/partner-portal/opportunities/${id}`;
  const signedIn = typeof window !== "undefined" && PartnerSession.isSignedIn();

  const shell = (children: React.ReactNode) => (
    <PublicShell brand="AHNi Partners" contactEmail={GRANTS_EMAIL} links={LINKS} footerNote="AHNi does not charge applicants any fee to apply for a sub-grant.">
      {children}
    </PublicShell>
  );

  if (isLoading) return shell(<PublicLoading />);
  if (isError || !advert)
    return shell(
      <PublicMessage contact={CG_CONTACT} title="Advert not found" message="This sub-grant advert doesn't exist or is no longer published." />
    );

  if (done)
    return shell(
      <PublicMessage
        tone="success"
        title="Application received"
        message={
          <>
            <p>
              Thank you. Your application for <strong>{advert.title}</strong> has been received (reference{" "}
              <strong>{done.reference}</strong>).
            </p>
            <p className="mt-3">
              We have sent a link to <strong>{done.email}</strong> to set the password for your partner portal account. In the
              portal you can follow the application and, if you are awarded, see the award, its payments and your financial
              reports. Check your spam folder if the e-mail doesn't arrive within a few minutes.
            </p>
          </>
        }
        action={{ label: "Go to the partner portal", href: "/partner-portal/login" }}
      />
    );

  const submit = (form: FormData) => {
    setFormError("");
    setAccountExists(false);
    apply.mutate(form, {
      onSuccess: (r) => {
        setDone({ email: r.data.email, reference: r.data.reference });
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
      onError: (e: any) => {
        if (e?.response?.status === 409) setAccountExists(true);
        setFormError(errorMessage(e, "Your application could not be sent. Try again."));
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
    });
  };

  return shell(
    <div className="space-y-6">
      <PublicCard>
        <AdvertSummary advert={advert} />
        <p className="mt-6 text-sm text-gray-600">
          Questions about this advert go to AHNi&apos;s Contracts &amp; Grants team at{" "}
          <a className="font-medium text-primary hover:underline" href={`mailto:${GRANTS_EMAIL}`}>
            {GRANTS_EMAIL}
          </a>
          .
        </p>
      </PublicCard>

      {!advert.accepting_applications ? (
        <PublicMessage contact={CG_CONTACT} title="Not taking applications" message={advert.not_accepting_reason} />
      ) : (
        <PublicCard>
          <div className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Apply for this sub-grant</h2>
              <p className="text-sm text-gray-600">
                Applying for the first time? Fill in the form. Your organisation gets a partner portal account.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href={signedIn ? portalApply : `/partner-portal/login?next=${encodeURIComponent(portalApply)}`}>
                <LogIn className="mr-2 h-4 w-4" />
                {signedIn ? "Apply from the portal" : "Have an account? Sign in"}
              </Link>
            </Button>
          </div>

          {formError && (
            <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {formError}
              {accountExists && (
                <div className="mt-3">
                  <Button asChild size="sm">
                    <Link href={`/partner-portal/login?next=${encodeURIComponent(portalApply)}`}>Sign in and apply</Link>
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="mt-6">
            <SubGrantApplicationForm
              organisationTypes={advert.organisation_types}
              suggestedDocuments={advert.suggested_documents}
              showContact
              submitting={apply.isPending}
              serverErrors={apply.error ? fieldErrors(apply.error) : {}}
              onSubmit={submit}
            />
          </div>
        </PublicCard>
      )}
    </div>
  );
}
