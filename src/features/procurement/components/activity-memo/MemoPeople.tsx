"use client";

import { format } from "date-fns";
import { personLabel } from "@/features/procurement/utils/memoDisplay";

// The memo letter's addressees as AHNi writes them: To (the approver), Through (reviewers, then
// authorisers, in the order they sign) and From, each with the date they signed (blank until then).
const day = (d?: string | null) => {
  if (!d) return "";
  const parsed = new Date(d);
  return isNaN(parsed.getTime()) ? "" : format(parsed, "dd/MM/yyyy");
};

type Row = { label: string; people: { who: string; date: string }[] };

export default function MemoPeople({ memo }: { memo: any }) {
  const list = (xs: any) => (Array.isArray(xs) ? xs : xs ? [xs] : []);
  const rows: Row[] = [
    { label: "To", people: list(memo?.approved_by_details).map((u: any) => ({ who: personLabel(u), date: day(memo?.approved_date) })) },
    {
      label: "Through",
      people: [
        ...list(memo?.reviewed_by_details).map((u: any) => ({ who: personLabel(u), date: day(memo?.reviewed_date) })),
        ...list(memo?.authorised_by_details).map((u: any) => ({ who: personLabel(u), date: day(memo?.authorised_date) })),
      ],
    },
    {
      label: "From",
      people: list(memo?.created_by_details).map((u: any) => ({ who: personLabel(u), date: day(memo?.created_date || memo?.requested_date) })),
    },
  ];
  // Plain rows (not a table), so the print stylesheet's table borders don't box the addressees in.
  return (
    <div className="space-y-1 text-sm">
      {rows.map((row) =>
        (row.people.length ? row.people : [{ who: "Not assigned", date: "" }]).map((p, i) => (
          <div key={`${row.label}-${i}`} className="flex items-end gap-3">
            <span className="w-20 shrink-0 font-bold">{i === 0 ? `${row.label}:` : ""}</span>
            <span className="flex-1">{p.who}</span>
            <span className="w-32 shrink-0 border-b border-dotted border-gray-400" />
            <span className="w-24 shrink-0 text-right text-gray-700">{p.date}</span>
          </div>
        ))
      )}
    </div>
  );
}
