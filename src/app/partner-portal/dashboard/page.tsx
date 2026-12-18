"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, Award, FileText, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APPLICATION_TONE, fmtDate, usePartnerDashboard } from "@/features/partner-portal/api";
import { Empty, Loaded, PageHeader, Panel, Pill, applicationLabel } from "@/features/partner-portal/components/ui";

export default function PartnerDashboardPage() {
  const q = usePartnerDashboard();
  return (
    <Loaded q={q}>
      {(d) => (
        <>
          <PageHeader title={d.organisation} subtitle="Your applications, awards and reports with AHNi." />

          {(d.sfrs_queried > 0 || d.sfrs_to_complete > 0) && (
            <div className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="flex-1">
                {d.sfrs_queried > 0 && (
                  <p>
                    <strong>{d.sfrs_queried}</strong> financial report{d.sfrs_queried === 1 ? " was" : "s were"} returned for correction.
                  </p>
                )}
                {d.sfrs_to_complete - d.sfrs_queried > 0 && (
                  <p>
                    <strong>{d.sfrs_to_complete - d.sfrs_queried}</strong> financial report
                    {d.sfrs_to_complete - d.sfrs_queried === 1 ? " is" : "s are"} waiting for you to complete. Late reports hold payments.
                  </p>
                )}
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href="/partner-portal/awards">Open reports</Link>
              </Button>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: Megaphone, label: "Open sub-grants", value: d.open_opportunities, hint: "you haven't applied for", href: "/partner-portal/opportunities" },
              { icon: FileText, label: "Applications", value: d.applications, hint: `${d.applications_in_review} in review`, href: "/partner-portal/applications" },
              { icon: Award, label: "Awards", value: d.awards, hint: `${d.active_awards} active`, href: "/partner-portal/awards" },
            ].map((c) => (
              <Link key={c.label} href={c.href} className="group rounded-xl border bg-white p-5 shadow-sm transition hover:border-primary/40">
                <div className="flex items-center justify-between">
                  <c.icon className="h-5 w-5 text-primary" />
                  <ArrowRight className="h-4 w-4 text-gray-300 group-hover:text-primary" />
                </div>
                <p className="mt-3 text-3xl font-bold text-gray-900">{c.value}</p>
                <p className="text-sm font-medium text-gray-700">{c.label}</p>
                <p className="text-xs text-gray-500">{c.hint}</p>
              </Link>
            ))}
          </div>

          <Panel title="Recent applications" className="mt-6">
            {d.recent_applications.length === 0 ? (
              <Empty>
                No applications yet.{" "}
                <Link href="/partner-portal/opportunities" className="text-primary hover:underline">
                  See open sub-grants
                </Link>
              </Empty>
            ) : (
              <ul className="divide-y">
                {d.recent_applications.map((a) => (
                  <li key={a.id}>
                    <Link href={`/partner-portal/applications/${a.id}`} className="flex items-center justify-between gap-4 py-3 hover:text-primary">
                      <div>
                        <p className="font-medium">{a.sub_grant.title}</p>
                        <p className="text-xs text-gray-500">
                          Ref. {a.reference} · submitted {fmtDate(a.submitted_on)}
                        </p>
                      </div>
                      <Pill tone={APPLICATION_TONE[a.status]}>{applicationLabel(a.status, a.status_display)}</Pill>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      )}
    </Loaded>
  );
}
