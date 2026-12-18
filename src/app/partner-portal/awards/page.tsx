"use client";

import Link from "next/link";
import { fmtDate, fmtMoney, usePartnerAwards } from "@/features/partner-portal/api";
import { Empty, Loaded, PageHeader, Pill } from "@/features/partner-portal/components/ui";

const AWARD_TONE: Record<string, string> = {
  ACTIVE: "bg-green-50 text-green-700 border-green-200",
  SUSPENDED: "bg-amber-50 text-amber-700 border-amber-200",
  TERMINATED: "bg-red-50 text-red-700 border-red-200",
  COMPLETED: "bg-gray-100 text-gray-600 border-gray-200",
};

export default function PartnerAwardsPage() {
  const q = usePartnerAwards();
  return (
    <>
      <PageHeader title="Awards & reports" subtitle="Your sub-awards from AHNi, their payments and your financial reports (SFRs)." />
      <Loaded q={q}>
        {(awards) =>
          awards.length === 0 ? (
            <Empty>Your organisation has no awards yet. When AHNi awards you a sub-grant it appears here.</Empty>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {awards.map((a) => (
                <Link key={a.id} href={`/partner-portal/awards/${a.id}`} className="rounded-xl border bg-white p-5 shadow-sm transition hover:border-primary/40">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-semibold text-gray-900">{a.sub_grant.title}</h2>
                    <Pill tone={AWARD_TONE[a.award_status]}>{a.award_status.charAt(0) + a.award_status.slice(1).toLowerCase()}</Pill>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">{[a.coverage, a.sub_grant.project].filter(Boolean).join(" · ")}</p>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs text-gray-500">Award amount</dt>
                      <dd className="font-medium">{fmtMoney(a.amount_usd, "USD")}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-gray-500">Period</dt>
                      <dd className="font-medium">
                        {fmtDate(a.implementation_start)} – {fmtDate(a.implementation_end)}
                      </dd>
                    </div>
                  </dl>
                </Link>
              ))}
            </div>
          )
        }
      </Loaded>
    </>
  );
}
