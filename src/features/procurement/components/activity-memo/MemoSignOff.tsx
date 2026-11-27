"use client";

import { format } from "date-fns";

// The memo's sign-off row as printed on the expense sheet: everyone the memo goes through, with the
// date each signed (blank until they act).
const names = (xs: any) =>
  (Array.isArray(xs) ? xs : xs ? [xs] : [])
    .map((u: any) => u?.name || [u?.first_name, u?.last_name].filter(Boolean).join(" ") || u?.email)
    .filter(Boolean)
    .join(", ");

const day = (d?: string | null) => {
  if (!d) return "";
  const parsed = new Date(d);
  return isNaN(parsed.getTime()) ? "" : format(parsed, "PP");
};

export default function MemoSignOff({ memo }: { memo: any }) {
  const roles = [
    { label: "Prepared by", who: names(memo?.created_by_details), date: day(memo?.created_date || memo?.requested_date) },
    { label: "Reviewed by", who: names(memo?.reviewed_by_details), date: day(memo?.reviewed_date) },
    { label: "Authorised by", who: names(memo?.authorised_by_details), date: day(memo?.authorised_date) },
    { label: "Approved by", who: names(memo?.approved_by_details), date: day(memo?.approved_date) },
  ];
  return (
    <table className="w-full border-collapse text-sm">
      <tbody>
        <tr>
          {roles.map((r, i) => (
            <td
              key={r.label}
              className={`p-4 align-top ${i < roles.length - 1 ? "border-r border-black" : ""}`}
              style={{ width: `${100 / roles.length}%` }}
            >
              <div className="mb-2 font-bold">{r.label}:</div>
              <div className="mb-3">{r.who || "Not assigned"}</div>
              <div className="mb-3">
                <span className="font-bold">Sign:</span>
                <div className="h-12 mt-2 border-b border-dotted border-gray-400" />
              </div>
              <div>
                <span className="font-bold">Date:</span> <span className="ml-1">{r.date || "___________"}</span>
              </div>
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}
