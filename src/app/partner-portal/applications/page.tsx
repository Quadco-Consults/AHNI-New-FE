"use client";

import Link from "next/link";
import { APPLICATION_TONE, fmtDate, usePartnerApplications } from "@/features/partner-portal/api";
import { Empty, Loaded, PageHeader, Pill, applicationLabel } from "@/features/partner-portal/components/ui";

export default function PartnerApplicationsPage() {
  const q = usePartnerApplications();
  return (
    <>
      <PageHeader title="Applications" subtitle="Every sub-grant your organisation has applied for, and where it stands." />
      <Loaded q={q}>
        {(apps) =>
          apps.length === 0 ? (
            <Empty>
              No applications yet.{" "}
              <Link href="/partner-portal/opportunities" className="text-primary hover:underline">
                See open sub-grants
              </Link>
            </Empty>
          ) : (
            <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Sub-grant</th>
                    <th className="hidden px-4 py-3 sm:table-cell">Reference</th>
                    <th className="hidden px-4 py-3 md:table-cell">Submitted</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {apps.map((a) => (
                    <tr key={a.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <Link href={`/partner-portal/applications/${a.id}`} className="font-medium text-gray-900 hover:text-primary">
                          {a.sub_grant.title}
                        </Link>
                        <p className="text-xs text-gray-500">{a.sub_grant.award_type}</p>
                      </td>
                      <td className="hidden px-4 py-3 font-mono text-xs sm:table-cell">{a.reference}</td>
                      <td className="hidden px-4 py-3 md:table-cell">{fmtDate(a.submitted_on)}</td>
                      <td className="px-4 py-3">
                        <Pill tone={APPLICATION_TONE[a.status]}>{applicationLabel(a.status, a.status_display)}</Pill>
                        {a.award_id && (
                          <Link href={`/partner-portal/awards/${a.award_id}`} className="ml-2 text-xs text-primary hover:underline">
                            View award
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </Loaded>
    </>
  );
}
