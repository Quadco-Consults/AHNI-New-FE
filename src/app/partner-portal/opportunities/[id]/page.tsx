"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { errorMessage, fieldErrors, PartnerSession, usePartnerApply, usePartnerOpportunity } from "@/features/partner-portal/api";
import AdvertSummary from "@/features/partner-portal/components/AdvertSummary";
import SubGrantApplicationForm from "@/features/partner-portal/components/SubGrantApplicationForm";
import { Loaded, PageHeader, Panel } from "@/features/partner-portal/components/ui";

export default function PartnerApplyPage() {
  const id = (useParams<{ id: string }>()?.id ?? "") as string;
  const router = useRouter();
  const q = usePartnerOpportunity(id);
  const apply = usePartnerApply(id);
  const [error, setError] = useState("");

  return (
    <>
      <PageHeader title="Sub-grant advert" back={{ href: "/partner-portal/opportunities", label: "Open sub-grants" }} />
      <Loaded q={q}>
        {(a) => (
          <div className="space-y-6">
            <Panel>
              <AdvertSummary advert={a} />
            </Panel>
            {a.my_application ? (
              <Panel>
                <p className="text-sm text-gray-700">Your organisation has already applied for this sub-grant.</p>
                <Button asChild className="mt-3" size="sm">
                  <Link href={`/partner-portal/applications/${a.my_application.id}`}>View your application</Link>
                </Button>
              </Panel>
            ) : !a.accepting_applications ? (
              <Panel>
                <p className="text-sm text-gray-700">{a.not_accepting_reason}</p>
              </Panel>
            ) : (
              <Panel title="Apply">
                <p className="mb-6 text-sm text-gray-600">
                  We&apos;ve filled in your organisation&apos;s details from your last application. Check them before you submit.
                </p>
                {error && <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
                <SubGrantApplicationForm
                  organisationTypes={a.organisation_types}
                  suggestedDocuments={a.suggested_documents}
                  prefill={{ ...(a.prefill || {}), email: (a.prefill?.email as string) || PartnerSession.profile()?.email || "" }}
                  submitting={apply.isPending}
                  serverErrors={apply.error ? fieldErrors(apply.error) : {}}
                  onSubmit={(form) => {
                    setError("");
                    apply.mutate(form, {
                      onSuccess: (app) => {
                        toast.success("Application submitted.");
                        router.push(`/partner-portal/applications/${app.id}`);
                      },
                      onError: (e) => {
                        setError(errorMessage(e, "Your application could not be sent. Try again."));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      },
                    });
                  }}
                />
              </Panel>
            )}
          </div>
        )}
      </Loaded>
    </>
  );
}
