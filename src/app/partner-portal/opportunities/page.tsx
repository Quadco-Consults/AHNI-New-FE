"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { APPLICATION_TONE, fmtDate, usePartnerOpportunities } from "@/features/partner-portal/api";
import { Empty, Loaded, PageHeader, Pill, applicationLabel } from "@/features/partner-portal/components/ui";

export default function PartnerOpportunitiesPage() {
  const q = usePartnerOpportunities();
  return (
    <>
      <PageHeader title="Open sub-grants" subtitle="Sub-grants AHNi is advertising now." />
      <Loaded q={q}>
        {(ads) =>
          ads.length === 0 ? (
            <Empty>AHNi is not advertising any sub-grants at the moment. New adverts appear here and on the opportunities page.</Empty>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {ads.map((a) => (
                <div key={a.id} className="flex flex-col rounded-xl border bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-semibold text-gray-900">{a.title}</h2>
                    {a.my_application && (
                      <Pill tone={APPLICATION_TONE[a.my_application.status]}>
                        {applicationLabel(a.my_application.status, a.my_application.status_display)}
                      </Pill>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-gray-600">
                    {[a.award_type, a.locations.join(", ") || null].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-3 text-sm">
                    <span className="text-gray-500">Applications close </span>
                    <span className="font-medium">{fmtDate(a.closing_date)}</span>
                  </p>
                  {!a.accepting_applications && !a.my_application && (
                    <p className="mt-1 text-xs text-gray-500">{a.not_accepting_reason}</p>
                  )}
                  <div className="mt-4 flex flex-1 items-end">
                    {a.my_application ? (
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/partner-portal/applications/${a.my_application.id}`}>View your application</Link>
                      </Button>
                    ) : (
                      <Button asChild size="sm" disabled={!a.accepting_applications}>
                        <Link href={`/partner-portal/opportunities/${a.id}`}>{a.accepting_applications ? "View and apply" : "View advert"}</Link>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        }
      </Loaded>
    </>
  );
}
