"use client";

import { format } from "date-fns";

// The sign-off rows at the foot of AHNi's expense sheet: Prepared by (who raised the memo),
// Reviewed by (the memo's reviewers) and Approved by (the approver), each with room to sign and the
// date they acted (blank until then).
const names = (xs: any) =>
  (Array.isArray(xs) ? xs : xs ? [xs] : [])
    .map((u: any) => u?.name || [u?.first_name, u?.last_name].filter(Boolean).join(" ") || u?.email)
    .filter(Boolean)
    .join(", ");

const day = (d?: string | null) => {
  if (!d) return "";
  const parsed = new Date(d);
  return isNaN(parsed.getTime()) ? "" : format(parsed, "dd/MM/yyyy");
};

export default function MemoSignOff({ memo }: { memo: any }) {
  const rows = [
    { label: "Prepared by", who: names(memo?.created_by_details), date: day(memo?.created_date || memo?.requested_date) },
    { label: "Reviewed by", who: names(memo?.reviewed_by_details), date: day(memo?.reviewed_date) },
    { label: "Approved by", who: names(memo?.approved_by_details), date: day(memo?.approved_date) },
  ];
  const cell = "border border-black px-1.5 align-bottom";
  return (
    <table className="w-full border-collapse text-[13px]">
      <colgroup>
        <col style={{ width: "38%" }} />
        <col style={{ width: "32%" }} />
        <col style={{ width: "30%" }} />
      </colgroup>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="h-16 break-inside-avoid">
            <td className={`${cell} pb-1 font-bold`}>{r.label}: {r.who}</td>
            <td className={`${cell} pb-1`}>Sign:</td>
            <td className={`${cell} pb-1`}>Date: {r.date}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
