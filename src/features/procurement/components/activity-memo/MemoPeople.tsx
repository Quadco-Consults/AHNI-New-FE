"use client";

import { format } from "date-fns";

// The memo's addressees as on AHNi's internal memo: To (the approver), Through (reviewers, then
// authorisers, in the order they sign) and From. Each name in bold with "(Position, AHNi)" after it,
// room to sign, and the date that person acted (blank until then).
const day = (d?: string | null) => {
  if (!d) return "";
  const parsed = new Date(d);
  return isNaN(parsed.getTime()) ? "" : format(parsed, "dd/MM/yyyy");
};

const nameOf = (u: any) =>
  (u?.name && u.name !== "N/A" ? u.name : "") || [u?.first_name, u?.last_name].filter(Boolean).join(" ") || u?.email || "";
const roleOf = (u: any) => {
  const raw = typeof u?.position === "object" ? u?.position?.name : u?.position || u?.designation;
  const position = raw && raw !== "N/A" ? raw : "";
  return position ? `(${position}, AHNi)` : "(AHNi)";
};

type Person = { name: string; role: string; date: string };
type Row = { label: string; people: Person[] };

export default function MemoPeople({ memo }: { memo: any }) {
  const list = (xs: any) => (Array.isArray(xs) ? xs : xs ? [xs] : []);
  const person = (u: any, date?: string | null): Person => ({ name: nameOf(u), role: roleOf(u), date: day(date) });
  const rows: Row[] = [
    { label: "To:", people: list(memo?.approved_by_details).map((u: any) => person(u, memo?.approved_date)) },
    {
      label: "Through:",
      people: [
        ...list(memo?.reviewed_by_details).map((u: any) => person(u, memo?.reviewed_date)),
        ...list(memo?.authorised_by_details).map((u: any) => person(u, memo?.authorised_date)),
      ],
    },
    { label: "From:", people: list(memo?.created_by_details).map((u: any) => person(u, memo?.created_date || memo?.requested_date)) },
  ];
  return (
    <div className="space-y-4 text-[14px]">
      {rows.map((row) => {
        const people = row.people.length ? row.people : [{ name: "", role: "", date: "" }];
        return (
          <div key={row.label} className="grid grid-cols-[120px_1fr] items-center">
            <span className="font-bold">{row.label}</span>
            <div className="space-y-3">
              {people.map((p, i) => (
                <div key={i} className="grid grid-cols-[1fr_170px_110px] items-end">
                  <span>
                    <span className="font-bold">{p.name}</span> {p.role}
                  </span>
                  <span />
                  <span className="text-[13px]">{p.date}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
