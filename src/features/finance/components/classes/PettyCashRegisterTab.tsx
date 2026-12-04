"use client";

/** Paid petty cash by class and GL account over a date range (manual md 617). */
import { Fragment, useEffect, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Input } from "@/components/ui/input";
import { amount, apiMessage, unwrapAll } from "./classApi";
import { shortDate } from "@/features/finance/utils/financeApi";

type Item = { certificate_number: string | null; date: string | null; payee: string | null; purpose: string | null; amount: string };
type Group = { class: string; gl_account: string; count: number; total: string; items: Item[] };

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const firstOfMonth = () => { const d = new Date(); return ymd(new Date(d.getFullYear(), d.getMonth(), 1)); };
const today = () => ymd(new Date());

export default function PettyCashRegisterTab({ projectId }: { projectId: string }) {
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(today());
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const badRange = !!from && !!to && from > to;

  useEffect(() => {
    if (badRange) return;
    setLoading(true);
    const p = new URLSearchParams({ project: projectId });
    if (from) p.set("date_from", from);
    if (to) p.set("date_to", to);
    AxiosWithToken.get(`projects/classes/petty-cash-register/?${p.toString()}`)
      .then((r) => { const d = unwrapAll<any>(r.data); setGroups(Array.isArray(d) ? d : []); setFailed(""); })
      .catch((e) => { setGroups([]); setFailed(apiMessage(e, "The register could not be loaded.")); })
      .finally(() => setLoading(false));
  }, [projectId, from, to, badRange]);

  const total = groups.reduce((t, g) => t + (Number(g.total) || 0), 0);
  const count = groups.reduce((t, g) => t + g.count, 0);
  const unclassified = groups.filter((g) => g.class === "Unclassified").reduce((t, g) => t + (Number(g.total) || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm"><span className="font-medium">Paid from</span>
          <Input type="date" className="mt-1 w-44" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-sm"><span className="font-medium">to</span>
          <Input type="date" className="mt-1 w-44" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <p className="pb-2 text-sm text-gray-600">Paid petty cash only, grouped by class and GL account.</p>
      </div>
      {badRange && <p className="text-sm text-red-600">The start date is after the end date.</p>}

      {!badRange && (loading && groups.length === 0 ? <p className="p-4 text-sm text-gray-500">Loading register...</p>
        : failed ? <p className="p-4 text-sm text-red-600">{failed}</p>
        : groups.length === 0 ? <p className="rounded-lg border p-6 text-sm text-gray-500">No paid petty cash on this project in this period.</p>
        : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left text-xs uppercase text-gray-500">
                  <th className="p-2">Class</th>
                  <th className="p-2">GL account</th>
                  <th className="p-2 text-right">Payments</th>
                  <th className="p-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => {
                  const key = `${g.class}|${g.gl_account}`;
                  const isOpen = !!open[key];
                  return (
                    <Fragment key={key}>
                      <tr className={`cursor-pointer border-t hover:bg-gray-50 ${g.class === "Unclassified" ? "text-amber-800" : ""}`}
                          onClick={() => setOpen({ ...open, [key]: !isOpen })}>
                        <td className="p-2">
                          <span className="inline-flex items-start gap-1">
                            {isOpen ? <ChevronDown className="mt-0.5 h-4 w-4 shrink-0" /> : <ChevronRight className="mt-0.5 h-4 w-4 shrink-0" />}
                            <span className="font-mono text-xs break-all">{g.class === "Unclassified" ? "Not yet classified" : g.class}</span>
                          </span>
                        </td>
                        <td className="p-2">{g.gl_account}</td>
                        <td className="p-2 text-right">{g.count}</td>
                        <td className="p-2 text-right font-mono">{amount(g.total)}</td>
                      </tr>
                      {isOpen && g.items.map((it, i) => (
                        <tr key={`${key}-${i}`} className="bg-gray-50/60 text-xs">
                          <td className="py-1 pl-8 pr-2">{it.certificate_number || "No certificate number"} - {shortDate(it.date)}</td>
                          <td className="px-2 py-1">{[it.payee, it.purpose].filter(Boolean).join(": ")}</td>
                          <td />
                          <td className="px-2 py-1 text-right font-mono">{amount(it.amount)}</td>
                        </tr>
                      ))}
                    </Fragment>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t bg-gray-50 font-semibold">
                  <td className="p-2" colSpan={2}>Total{unclassified > 0 ? ` (of which ${amount(unclassified)} not yet classified)` : ""}</td>
                  <td className="p-2 text-right">{count}</td>
                  <td className="p-2 text-right font-mono">{amount(total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ))}
    </div>
  );
}
