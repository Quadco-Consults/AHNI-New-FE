"use client";

/** Sub-award tracker: per sub-award its dates, ceiling, obligations, payments, reported spending,
 * advance outstanding, last reported month and overdue SFRs. */
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CG_ROUTES } from "@/constants/RouterConstants";
import { ListTable, PageHeader, fmtDate, money, td, tdNum } from "@/components/workflow/RecordUi";
import { monthLabel, useSubAwardTracker } from "@/features/contracts-grants/controllers/sfrController";

export default function SubAwardTracker() {
  const { data = [], isLoading, error } = useSubAwardTracker();
  const held = data.filter((r) => r.payments_held).length;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title="Sub-award tracker"
        subtitle="Ceiling, obligations, payments and the spending reported on approved SFRs for every sub-award. Advance outstanding is what has been paid but not yet reported as spent."
        actions={
          <>
            <Link href={CG_ROUTES.SFRS_OVERDUE}>
              <Button variant="outline">Overdue SFRs</Button>
            </Link>
            <Link href={CG_ROUTES.SFRS}>
              <Button variant="outline">All SFRs</Button>
            </Link>
          </>
        }
      />
      {held > 0 && (
        <p className="text-sm text-red-800">
          Payments are held for {held} sub-award(s) with overdue SFRs.
        </p>
      )}
      <ListTable
        head={["Sub-award", "Period", "Ceiling (NGN)", "Obligated (USD)", "Paid (NGN)", "Reported (NGN)", "Advance outstanding (NGN)", "Last reported", "Overdue SFRs", ""]}
        isLoading={isLoading}
        error={error}
        empty={data.length === 0}
      >
        {data.map((r) => (
          <tr key={r.award} className="border-t border-gray-100">
            <td className={`${td} max-w-xs`}>
              {r.award_label}
              {r.payments_held && (
                <div className="mt-1">
                  <Badge variant="rejected">Payments held</Badge>
                </div>
              )}
            </td>
            <td className={`${td} whitespace-nowrap`}>
              {fmtDate(r.start)}
              <div className="text-xs text-gray-500">to {fmtDate(r.end)}</div>
            </td>
            <td className={tdNum}>
              {money(r.ceiling_ngn)}
              {Number(r.ceiling_usd) > 0 && <div className="text-xs text-gray-500">USD {money(r.ceiling_usd)}</div>}
            </td>
            <td className={tdNum}>{money(r.obligated)}</td>
            <td className={tdNum}>
              {money(r.paid)}
              {Number((r as any).paid_usd) > 0 && <div className="text-xs text-gray-500">USD {money((r as any).paid_usd)}</div>}
            </td>
            <td className={tdNum}>{money(r.reported_expenses)}</td>
            <td className={`${tdNum} ${Number(r.advance_outstanding) > 0 ? "font-semibold" : ""}`}>{money(r.advance_outstanding)}</td>
            <td className={td}>{r.last_reported_month ? monthLabel(r.last_reported_month) : <span className="text-gray-500">None yet</span>}</td>
            <td className={`${tdNum} ${r.sfrs_overdue ? "font-semibold text-red-700" : ""}`}>{r.sfrs_overdue}</td>
            <td className={`${td} whitespace-nowrap text-right`}>
              <Link className="text-blue-700 hover:underline" href={`${CG_ROUTES.SFRS}?award=${r.award}`}>
                SFRs
              </Link>
            </td>
          </tr>
        ))}
      </ListTable>
    </div>
  );
}
