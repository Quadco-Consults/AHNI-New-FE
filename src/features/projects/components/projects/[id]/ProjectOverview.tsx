"use client";

import { useState } from "react";
import Link from "next/link";

/**
 * A project at a glance (from /projects/<id>/overview/): the money line award -> obligated ->
 * received -> committed -> spent, spending against time, budget lines, sub-awards and indicators,
 * recent spending and open commitments. Donor money is in the project's currency (USD); AHNi's
 * spending is in naira, converted at the rate on each date.
 */

const usd = (v: any) =>
  v == null ? "" : `$${Number(v).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
const ngn = (v: any) =>
  v == null ? "" : `₦${Number(v).toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
const day = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : t.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const pct = (part: number, whole: number) => (whole ? Math.min(100, Math.max(0, (part * 100) / whole)) : 0);

function Card({ title, children, note }: { title: string; children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <div className="mb-3">
        <h3 className="font-semibold text-gray-900">{title}</h3>
        {note && <p className="text-xs text-gray-500 mt-0.5">{note}</p>}
      </div>
      {children}
    </div>
  );
}

function Step({ label, value, sub, tone = "gray" }: { label: string; value: string; sub?: string; tone?: string }) {
  const ring: Record<string, string> = {
    gray: "border-gray-200", blue: "border-blue-300", green: "border-green-300", amber: "border-amber-300", red: "border-red-300",
  };
  return (
    <div className={`rounded-lg border-2 ${ring[tone]} bg-white p-3 min-w-[130px] flex-1`}>
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-lg font-semibold text-gray-900">{value}</div>
      {sub && <div className="text-xs text-gray-500">{sub}</div>}
    </div>
  );
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-gray-600"><span>{label}</span><span>{value.toFixed(value < 1 && value > 0 ? 2 : 0)}%</span></div>
      <div className="h-2.5 w-full rounded-full bg-gray-100">
        <div className={`h-2.5 rounded-full ${color}`} style={{ width: `${Math.max(value, value > 0 ? 1 : 0)}%` }} />
      </div>
    </div>
  );
}

export default function ProjectOverview({ data }: { data: any }) {
  const [showAllLines, setShowAllLines] = useState(false);
  if (!data) return null;
  const m = data.money || {};
  const t = data.time || {};
  const award = Number(m.award || 0);
  const spentUsd = Number(m.spent?.usd || 0);
  const lines: any[] = data.budget_lines || [];
  // lines with a budget or spending, largest first (set-up rows with no amount are left out)
  const realLines = lines.filter((l) => l.budget > 0 || l.spent > 0).sort((a, b) => (b.budget + b.spent) - (a.budget + a.spent));
  const shownLines = showAllLines ? realLines : realLines.slice(0, 10);
  const timeUsed = Number(t.percent_elapsed || 0);
  const spentPct = pct(spentUsd, award);
  const receivedPct = pct(Number(m.received || 0), award);
  const behind = timeUsed - spentPct > 25;

  return (
    <div className="space-y-5">
      {/* the money line: from the award to what is left */}
      <Card title="Money" note={`Donor money in ${m.currency || "USD"}; AHNi's spending in naira, converted at the rate on each date${m.rate_today ? ` (today ₦${Number(m.rate_today).toLocaleString()} = $1)` : ""}.`}>
        <div className="flex flex-wrap items-stretch gap-2">
          <Step label="Award" value={usd(m.award)} />
          <Step label="Obligated" value={usd(m.obligated)} sub={`${pct(m.obligated, award).toFixed(0)}% of award`} tone="blue" />
          <Step label="Received" value={usd(m.received)} sub={`${receivedPct.toFixed(0)}% of award`} tone="blue" />
          <Step label="Committed" value={usd(m.committed?.usd)} sub={ngn(m.committed?.ngn)} tone="amber" />
          <Step label="Spent" value={usd(m.spent?.usd)} sub={ngn(m.spent?.ngn)} tone="green" />
          <Step label="Available of received" value={usd(m.available_of_received)} tone={Number(m.available_of_received) < 0 ? "red" : "gray"} />
        </div>
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <Bar label="Time used" value={timeUsed} color="bg-gray-500" />
          <Bar label="Award received" value={receivedPct} color="bg-blue-500" />
          <Bar label="Award spent" value={spentPct} color={behind ? "bg-red-500" : "bg-green-500"} />
        </div>
        {behind && (
          <p className="mt-3 text-sm text-red-700">
            Spending is well behind time: {timeUsed.toFixed(0)}% of the period has passed but {spentPct === 0 ? "0" : spentPct.toFixed(spentPct < 1 ? 2 : 0)}% of the award is spent.
          </p>
        )}
      </Card>

      {/* budget lines */}
      <Card title="Budget lines" note="Approved budget (naira) and what has been paid against each line.">
        {data.spent_without_budget_line_ngn > 0 && (
          <p className="mb-3 rounded-md bg-amber-50 p-2 text-sm text-amber-800">
            {ngn(data.spent_without_budget_line_ngn)} was paid without a budget line, so it is missing from the lines below.
            Charge payment vouchers to a budget line.
          </p>
        )}
        {lines.length === 0 ? (
          <p className="text-sm text-gray-500">No budget lines are set up for this project.</p>
        ) : realLines.length === 0 ? (
          <p className="text-sm text-amber-700">
            {lines.length} budget lines are set up but none has an approved amount, so spending cannot be compared with the budget.
            Load the approved budget amounts.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="py-2 pr-3 font-medium">Line</th>
                    <th className="py-2 pr-3 font-medium">Description</th>
                    <th className="py-2 pr-3 font-medium text-right">Budget</th>
                    <th className="py-2 pr-3 font-medium text-right">Spent</th>
                    <th className="py-2 pr-3 font-medium text-right">Remaining</th>
                    <th className="py-2 font-medium w-32">Used</th>
                  </tr>
                </thead>
                <tbody>
                  {shownLines.map((l) => (
                    <tr key={l.id} className="border-b last:border-0">
                      <td className="py-2 pr-3 whitespace-nowrap">{l.code}</td>
                      <td className="py-2 pr-3">{l.description && l.description !== l.code ? l.description : ""}</td>
                      <td className="py-2 pr-3 text-right whitespace-nowrap">{ngn(l.budget)}</td>
                      <td className="py-2 pr-3 text-right whitespace-nowrap">{ngn(l.spent)}</td>
                      <td className={`py-2 pr-3 text-right whitespace-nowrap ${l.remaining < 0 ? "text-red-700" : ""}`}>{ngn(l.remaining)}</td>
                      <td className="py-2">
                        <div className="h-2 w-full rounded-full bg-gray-100">
                          <div className={`h-2 rounded-full ${l.percent_spent > 100 ? "bg-red-500" : "bg-green-500"}`} style={{ width: `${Math.min(l.percent_spent || 0, 100)}%` }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {realLines.length > 10 ? (
              <button className="mt-2 text-sm text-blue-700 hover:underline" onClick={() => setShowAllLines(!showAllLines)}>
                {showAllLines ? "Show fewer" : `Show all ${realLines.length} lines`}
              </button>
            ) : null}
          </>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* where the money went, and what is promised */}
        <Card title="Recent spending">
          {(data.recent_spending || []).length === 0 ? <p className="text-sm text-gray-500">No paid vouchers charged to this project.</p> : (
            <table className="w-full text-sm">
              <tbody>
                {data.recent_spending.map((v: any) => (
                  <tr key={v.id} className="border-b last:border-0">
                    <td className="py-2 pr-3 whitespace-nowrap">{day(v.date)}</td>
                    <td className="py-2 pr-3"><Link className="text-blue-700 hover:underline" href={`/dashboard/finance/payment-vouchers/${v.id}`}>{v.payee || v.number}</Link>
                      {v.budget_line ? <span className="text-gray-500"> · {v.budget_line}</span> : null}</td>
                    <td className="py-2 text-right whitespace-nowrap">{ngn(v.amount_ngn)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <Card title="Open commitments" note="Approved orders not yet paid.">
          {(data.commitments || []).length === 0 ? <p className="text-sm text-gray-500">None.</p> : (
            <table className="w-full text-sm">
              <tbody>
                {data.commitments.map((c: any) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-2 pr-3">
                      <Link className="text-blue-700 hover:underline"
                        href={c.kind === "Service order" ? `/dashboard/procurement/service-orders/${c.id}` : `/dashboard/procurement/purchase-order/${c.id}`}>
                        {c.number}
                      </Link> <span className="text-gray-500">{c.kind.toLowerCase()} · {c.supplier}</span>
                    </td>
                    <td className="py-2 text-right whitespace-nowrap">{ngn(c.unpaid_ngn)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card title="Sub-awards">
          {(data.sub_awards || []).length === 0 ? <p className="text-sm text-gray-500">No sub-awards.</p> : data.sub_awards.map((s: any) => (
            <div key={s.id} className="border-b py-2 last:border-0 text-sm">
              <div className="font-medium">{s.partners?.join(", ") || s.title}</div>
              <div className="text-gray-600">
                {ngn(s.amount_ngn)}{s.amount_usd ? ` (${usd(s.amount_usd)})` : ""} · {day(s.start)} to {day(s.end)}
              </div>
              {s.awards === 0 ? (
                <div className="text-amber-700">No award, advances or financial reports (SFRs) are recorded in the system for this sub-award.</div>
              ) : (
                <div className="text-gray-700">
                  Advanced {ngn(s.advanced_ngn)} · reported {ngn(s.reported_ngn)} ·{" "}
                  <span className={s.unreported_ngn > 0 ? "text-amber-700" : ""}>unreported {ngn(s.unreported_ngn)}</span>
                  {s.last_sfr ? ` · last SFR ${s.last_sfr.number} to ${day(s.last_sfr.period_end)} (${String(s.last_sfr.status).toLowerCase()})` : " · no SFR yet"}
                </div>
              )}
            </div>
          ))}
        </Card>
        <Card title="Indicators">
          {(data.indicators || []).length === 0 ? <p className="text-sm text-gray-500">No targets set.</p> : (
            <table className="w-full text-sm">
              <tbody>
                {data.indicators.map((i: any) => (
                  <tr key={i.code || i.name} className="border-b last:border-0">
                    <td className="py-2 pr-3">{i.name}</td>
                    <td className="py-2 pr-3 text-right whitespace-nowrap">{Number(i.achieved).toLocaleString()} / {Number(i.target).toLocaleString()}</td>
                    <td className={`py-2 text-right whitespace-nowrap ${i.on_target ? "text-green-700" : "text-red-700"}`}>{i.percent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
