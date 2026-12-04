"use client";

/** Sub-recipient Financial Reports: every SFR, filtered by sub-award and status. */
import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CG_ROUTES } from "@/constants/RouterConstants";
import { ListTable, PageHeader, StatusPill, fmtDate, inputClass, money, td, tdNum } from "@/components/workflow/RecordUi";
import { SFR_STATUSES, SFR_TONES, monthLabel, sfrs, useSubAwardTracker } from "@/features/contracts-grants/controllers/sfrController";

export default function SfrList() {
  const search = useSearchParams();
  const [award, setAward] = useState(search?.get("award") || "");
  const [status, setStatus] = useState(search?.get("status") || "");
  const { data: awards = [] } = useSubAwardTracker();
  const { data = [], isLoading, error } = sfrs.useList({ award, status });
  const held = awards.find((a) => a.award === award);

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title="Sub-recipient financial reports"
        subtitle="Monthly SFRs from sub-recipients: received and date-stamped, reviewed by Programs / C&G and Finance, approved by the Director of Finance and signed by the sub-award monitor. Late SFRs hold payments to the sub-recipient."
        actions={
          <>
            <Link href={CG_ROUTES.SFRS_OVERDUE}>
              <Button variant="outline">Overdue SFRs</Button>
            </Link>
            <Link href={CG_ROUTES.SUB_AWARD_TRACKER}>
              <Button variant="outline">Sub-award tracker</Button>
            </Link>
            <Link href={`${CG_ROUTES.SFR_CREATE}${award ? `?award=${award}` : ""}`}>
              <Button className="gap-2">
                <Plus size={16} /> New SFR
              </Button>
            </Link>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <select className={`${inputClass} !w-96`} value={award} onChange={(e) => setAward(e.target.value)} aria-label="Sub-award">
          <option value="">All sub-awards</option>
          {awards.map((a) => (
            <option key={a.award} value={a.award}>
              {a.award_label}
            </option>
          ))}
        </select>
        <select className={`${inputClass} !w-72`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          {SFR_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        {held?.payments_held && (
          <span className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs font-medium text-red-800">
            Payments held: {held.sfrs_overdue} SFR(s) overdue
          </span>
        )}
      </div>
      <ListTable
        head={["SFR no.", "Sub-award", "Period", "Due", "Received", "Expended this period", "Cumulative", "Status", ""]}
        isLoading={isLoading}
        error={error}
        empty={data.length === 0}
      >
        {data.map((s) => (
          <tr key={s.id} className="border-t border-gray-100">
            <td className={`${td} font-medium text-gray-900`}>{s.sfr_number}</td>
            <td className={`${td} max-w-xs`}>{s.award_label}</td>
            <td className={td}>{monthLabel(s.period_end)}</td>
            <td className={td}>{fmtDate(s.due_date)}</td>
            <td className={td}>{fmtDate(s.received_date)}</td>
            <td className={tdNum}>{money(s.totals.expended_this_period, `${s.currency} `)}</td>
            <td className={tdNum}>{money(s.totals.cumulative)}</td>
            <td className={td}>
              <StatusPill status={s.status} label={s.status_display} tones={SFR_TONES} />
            </td>
            <td className={`${td} text-right`}>
              <Link className="text-blue-700 hover:underline" href={CG_ROUTES.SFR_DETAIL.replace(":id", s.id)}>
                Open
              </Link>
            </td>
          </tr>
        ))}
      </ListTable>
    </div>
  );
}
