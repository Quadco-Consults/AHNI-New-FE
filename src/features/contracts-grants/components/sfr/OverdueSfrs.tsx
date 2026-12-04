"use client";

/** SFRs past their due date and not yet received, for every sub-award (the list C&G sends to SPOs on the 25th). */
import Link from "next/link";
import { CG_ROUTES } from "@/constants/RouterConstants";
import { Button } from "@/components/ui/button";
import { ListTable, PageHeader, fmtDate, td, tdNum } from "@/components/workflow/RecordUi";
import { monthLabel, useOverdueSfrs } from "@/features/contracts-grants/controllers/sfrController";

export default function OverdueSfrs() {
  const { data = [], isLoading, error } = useOverdueSfrs();
  const awards = new Set(data.map((r) => r.award)).size;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={CG_ROUTES.SFRS}
        backLabel="All SFRs"
        title="Overdue SFRs"
        subtitle="Monthly SFRs due 15 days after the period ends that have not been received. Payments to a sub-recipient are held while any of its SFRs is overdue."
        actions={
          <Link href={CG_ROUTES.SUB_AWARD_TRACKER}>
            <Button variant="outline">Sub-award tracker</Button>
          </Link>
        }
      />
      {data.length > 0 && (
        <p className="text-sm text-gray-700">
          {data.length} SFR(s) overdue across {awards} sub-award(s).
        </p>
      )}
      <ListTable head={["Sub-award", "Period", "Due date", "Days late", ""]} isLoading={isLoading} error={error} empty={data.length === 0}>
        {data.map((r) => (
          <tr key={`${r.award}-${r.period_start}`} className="border-t border-gray-100">
            <td className={`${td} max-w-md`}>{r.award_label}</td>
            <td className={td}>
              {monthLabel(r.period_end)}
              <div className="text-xs text-gray-500">
                {fmtDate(r.period_start)} to {fmtDate(r.period_end)}
              </div>
            </td>
            <td className={td}>{fmtDate(r.due_date)}</td>
            <td className={`${tdNum} font-semibold ${r.days_late > 30 ? "text-red-700" : "text-amber-700"}`}>{r.days_late}</td>
            <td className={`${td} whitespace-nowrap text-right`}>
              <Link
                className="text-blue-700 hover:underline"
                href={`${CG_ROUTES.SFR_CREATE}?award=${r.award}&period_start=${r.period_start}&period_end=${r.period_end}`}
              >
                Prepare SFR
              </Link>
              <span className="mx-2 text-gray-300">|</span>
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
