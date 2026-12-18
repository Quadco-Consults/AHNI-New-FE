"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SFR_TONE, fmtDate, fmtMoney, sfrPaymentLabel, usePartnerAward } from "@/features/partner-portal/api";
import FundRequests from "@/features/partner-portal/components/FundRequests";
import { Empty, Loaded, PageHeader, Panel, Pill } from "@/features/partner-portal/components/ui";

const PAY_TONE: Record<string, string> = {
  paid: "bg-green-50 text-green-700 border-green-200",
  requested: "bg-blue-50 text-blue-700 border-blue-200",
};

export default function PartnerAwardPage() {
  const id = (useParams<{ id: string }>()?.id ?? "") as string;
  const q = usePartnerAward(id);
  return (
    <Loaded q={q}>
      {(a) => (
        <>
          <PageHeader
            title={a.sub_grant.title}
            subtitle={[a.sub_grant.award_type, a.sub_grant.project].filter(Boolean).join(" · ")}
            back={{ href: "/partner-portal/awards", label: "Awards & reports" }}
          />

          {a.payment_hold && (
            <div className="mb-6 flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>{a.payment_hold}</p>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Award" className="lg:col-span-1">
              <dl className="space-y-3 text-sm">
                {[
                  ["Status", a.award_status.charAt(0) + a.award_status.slice(1).toLowerCase()],
                  ["Award amount", fmtMoney(a.amount_usd, "USD")],
                  ...(Number(a.amount_ngn) ? [["Naira equivalent", fmtMoney(a.amount_ngn)]] : []),
                  ["Award date", fmtDate(a.award_date)],
                  ["Implementation", `${fmtDate(a.implementation_start)} – ${fmtDate(a.implementation_end)}`],
                  ["Coverage", [a.coverage, ...a.coverage_states].filter(Boolean).join(", ") || "—"],
                  ...(a.expected_beneficiaries ? [["Expected beneficiaries", a.expected_beneficiaries.toLocaleString()]] : []),
                ].map(([k, v]) => (
                  <div key={k as string}>
                    <dt className="text-xs text-gray-500">{k}</dt>
                    <dd className="font-medium text-gray-900">{v}</dd>
                  </div>
                ))}
              </dl>
              {a.special_conditions && (
                <div className="mt-4 border-t pt-4">
                  <p className="text-xs text-gray-500">Special conditions</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-gray-800">{a.special_conditions}</p>
                </div>
              )}
            </Panel>

            <div className="space-y-6 lg:col-span-2">
              <Panel title="Financial reports (SFRs)">
                <p className="mb-4 text-sm text-gray-600">
                  Report your spending each period on the form AHNi prepares from your approved budget. Reports are due 15 days
                  after the period ends; late reports hold your next payment.
                </p>
                {a.sfrs.length === 0 ? (
                  <Empty>No reports yet. AHNi sets up each period&apos;s report; it will appear here.</Empty>
                ) : (
                  <ul className="divide-y">
                    {a.sfrs.map((s) => (
                      <li key={s.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-medium text-gray-900">
                            {fmtDate(s.period_start)} – {fmtDate(s.period_end)}
                          </p>
                          <p className={`text-xs ${s.overdue ? "font-medium text-red-600" : "text-gray-500"}`}>
                            {s.sfr_number} · {s.submitted_on ? `sent ${fmtDate(s.submitted_on)}` : `due ${fmtDate(s.due_date)}${s.overdue ? " (overdue)" : ""}`}
                          </p>
                          {s.payment && (
                            <p className={`text-xs font-medium ${s.payment.state === "paid" ? "text-green-700" : "text-blue-700"}`}>
                              {sfrPaymentLabel(s.payment)}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Pill tone={SFR_TONE[s.status]}>{s.status_display}</Pill>
                          <Button asChild size="sm" variant={s.can_edit ? "default" : "outline"}>
                            <Link href={`/partner-portal/sfrs/${s.id}`}>{s.can_edit ? "Complete" : "View"}</Link>
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>

              <FundRequests award={a} />

              <Panel title="Payments">
                {a.payments.length === 0 ? (
                  <Empty>No payments yet.</Empty>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="text-left text-xs uppercase tracking-wide text-gray-500">
                          <tr>
                            <th className="py-2 pr-4">Tranche</th>
                            <th className="py-2 pr-4">Amount</th>
                            <th className="py-2 pr-4">Paid on</th>
                            <th className="py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {a.payments.map((p) => (
                            <tr key={p.id}>
                              <td className="py-2 pr-4">
                                {p.tranche ? `Tranche ${p.tranche}` : "—"}
                                {p.description && <p className="text-xs text-gray-500">{p.description}</p>}
                              </td>
                              <td className="py-2 pr-4">
                                {p.amount_ngn ? fmtMoney(p.amount_ngn) : fmtMoney(p.amount_usd, "USD")}
                              </td>
                              <td className="py-2 pr-4">{fmtDate(p.paid_on)}</td>
                              <td className="py-2">
                                <Pill tone={PAY_TONE[p.status]}>{p.status === "requested" ? "Being processed" : p.status_display}</Pill>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-3 text-right text-sm">
                      Total paid: <strong>{fmtMoney(a.total_paid_ngn)}</strong>
                    </p>
                  </>
                )}
              </Panel>
            </div>
          </div>
        </>
      )}
    </Loaded>
  );
}
