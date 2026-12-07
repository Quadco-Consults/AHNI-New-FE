"use client";

import React from "react";
import logoPng from "assets/imgs/logo.png";
import { groupPrItems } from "@/features/procurement/utils/prItemGroups";
import { memoDisplay } from "@/features/procurement/utils/memoDisplay";
import DocumentClass from "@/features/finance/components/classes/DocumentClass";

/**
 * AHNi's Purchase Request Form, laid out as AHNi's own form (the BOT Retreat purchase request):
 * centred logo, organisation name, address and Tel/Fax, "PURCHASE REQUEST FORM"; Date of Request /
 * Required Date and Requesting Dept. / Deliver to; the items table with grey header and numbered
 * category bands; TOTAL; special instructions; then Requested / Reviewed / Authorised / Approved By
 * with name, signature and date.
 *
 * Names come from the request (or, for a step not yet taken, the person the activity memo names for
 * it); a date shows only once that step is done.
 */

const AHNI_NAME = "Achieving Health Nigeria Initiative (AHNi)";
const AHNI_ADDRESS = "No. 30 Anthony Enahoro Street, Utako District, Abuja, Nigeria";
const AHNI_PHONES = "Tel:  234-09-4615555 / 234-09-461500    Fax:  234-09-4615511";
const FONT = 'Calibri, Carlito, Arial, Helvetica, sans-serif';
const GREY = "#d9d9d9";

const personName = (u: any): string => {
  if (!u || typeof u !== "object") return "";
  return u.name || u.full_name || [u.first_name, u.last_name].filter(Boolean).join(" ") || "";
};
const firstOf = (xs: any) => (Array.isArray(xs) ? xs[0] : xs);
// a list row may carry the person as an object under the plain field instead of *_detail
const who = (detail: any, plain: any) => detail || (plain && typeof plain === "object" ? plain : null);

const shortDate = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : t.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" }).replace(/ /g, "-");
};
const requestDate = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : `${t.getMonth() + 1}/${t.getDate()}/${t.getFullYear()}`;
};
const num = (v: any) => (Number(v) || 0).toLocaleString("en-US");
const money2 = (v: any) => (Number(v) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// The FCO code for a line: the line's own FCO, else the memo's (codes only - never the activity text).
const fcoCode = (row: any, memo: any): string => {
  const code = (f: any) => f?.module_code || f?.code || f?.name || f?.module_name || "";
  const own = (row?.fconumber_details || []).map(code).filter(Boolean);
  if (own.length) return own.join(", ");
  if (typeof row?.fco === "string" && row.fco) return row.fco;
  const memos = (memo?.fconumber_details || []).map(code).filter(Boolean);
  if (memos.length) return memos.join(", ");
  const fromActivity = memoDisplay(memo).fco;
  return fromActivity && fromActivity !== "N/A" ? fromActivity : "";
};

export default function AhniPurchaseRequestForm({ pr, memo, showClass = true }: { pr: any; memo?: any; showClass?: boolean }) {
  if (!pr) return null;
  const items: any[] = pr.items || [];
  const groups = groupPrItems(items);
  const total = items.reduce((s, r) => s + (Number(r?.amount ?? r?.sub_total_amount) || 0), 0);

  const signers = [
    { label: "Requested By:", who: personName(who(pr.requested_by_detail, pr.requested_by)), date: pr.requested_date || pr.request_date || pr.date_of_request },
    {
      label: "Reviewed By:",
      who: personName(who(pr.reviewed_by_detail, pr.reviewed_by)) || personName(firstOf(memo?.reviewed_by_details)),
      date: pr.reviewed_date,
    },
    {
      label: "Authorised By:",
      who: personName(who(pr.authorised_by_detail || pr.authorized_by_detail, pr.authorised_by)) || personName(firstOf(memo?.authorised_by_details)),
      date: pr.authorised_date || pr.authorized_date,
    },
    {
      label: "Approved By:",
      who: personName(who(pr.approved_by_detail, pr.approved_by)) || personName(firstOf(memo?.approved_by_details)),
      date: pr.approved_date,
    },
  ];

  const cell = "border border-black px-1.5 py-[3px] text-[12px] leading-tight";
  const head = `${cell} font-bold align-bottom`;

  return (
    <div className="mx-auto max-w-[820px] bg-white px-6 py-8 text-black print:max-w-full print:px-0 print:py-0" style={{ fontFamily: FONT, printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
      {/* Letterhead */}
      <div className="flex flex-col items-center text-center">
        <img src={(logoPng as any).src ?? (logoPng as any)} alt="AHNi" className="h-[52px] w-auto" />
        <p className="mt-5 text-[13px] font-bold">{AHNI_NAME}</p>
        <p className="mt-1 text-[13px]">{AHNI_ADDRESS}</p>
        <p className="mt-1 whitespace-pre text-[13px]">{AHNI_PHONES}</p>
        <p className="mt-6 text-[15px] tracking-wide" style={{ fontFamily: '"Arial Black", "Arial Bold", Arial, sans-serif', fontWeight: 900 }}>
          PURCHASE REQUEST FORM
        </p>
      </div>

      {/* Request details */}
      <div className="mx-auto mt-6 grid w-[80%] grid-cols-[auto_1fr_auto_160px] items-center gap-x-4 gap-y-3 text-[13px]">
        <span className="text-right font-bold">Date of Request</span>
        <span>{requestDate(pr.date_of_request)}</span>
        <span>Required Date:</span>
        <span className="border border-black px-2 py-0.5 text-right">{shortDate(pr.date_required)}</span>
        <span className="text-right font-bold">Requesting Dept.</span>
        <span>{pr.requesting_department_detail?.name || ""}</span>
        <span>Deliver to:</span>
        <span className="border border-black px-2 py-0.5 text-right">{pr.location_detail?.name || ""}</span>
      </div>

      {/* Items */}
      <table className="mt-8 w-full border-collapse">
        <colgroup>
          <col style={{ width: "5%" }} />
          <col style={{ width: "32%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "17%" }} />
          <col style={{ width: "14%" }} />
          <col style={{ width: "12%" }} />
        </colgroup>
        <thead>
          <tr style={{ background: GREY }}>
            <th className={`${head} text-center`}>S/N</th>
            <th className={`${head} text-center`}>Description of items/services</th>
            <th className={`${head} text-center`}>FCO</th>
            <th className={`${head} text-center`}>NO of Persons/Unit</th>
            <th className={`${head} text-center`}>No of Days</th>
            <th className={`${head} text-right`}>Unit Cost</th>
            <th className={`${head} text-right`}>Amount =N=</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group, g) => (
            <React.Fragment key={group.heading}>
              <tr style={{ background: GREY }}>
                <td className={`${cell} text-center font-bold`}>{g + 1}</td>
                <td className={`${cell} text-center font-bold`}>{group.heading}</td>
                <td className={cell} />
                <td className={cell} />
                <td className={cell} />
                <td className={cell} />
                <td className={cell} />
              </tr>
              {group.items.map((row: any, i: number) => (
                <tr key={row?.id || i} className="break-inside-avoid">
                  <td className={cell} />
                  <td className={cell}>
                    {row.item_detail?.name || row.description || row.item_detail?.description || ""}
                    {showClass && (
                      <div className="print:hidden" data-html2canvas-ignore="true">
                        <DocumentClass compact className="mt-0.5 font-normal" document="purchase_request_item" id={row?.id}
                                       projectId={pr.project} label={row?.charge_class_label} classId={row?.charge_class} />
                      </div>
                    )}
                  </td>
                  <td className={`${cell} text-center`}>{fcoCode(row, memo)}</td>
                  <td className={`${cell} text-center`}>{num(row.num_of_persons || row.quantity || 1)}</td>
                  <td className={`${cell} text-center`}>{num(row.duration || row.num_of_months || row.num_of_days || 1)}</td>
                  <td className={`${cell} text-right`}>{num(row.unit_cost)}</td>
                  <td className={`${cell} text-right`}>{num(row.amount ?? row.sub_total_amount)}</td>
                </tr>
              ))}
            </React.Fragment>
          ))}
          <tr style={{ background: GREY }}>
            <td className={cell} />
            <td className={`${cell} text-center font-bold`}>TOTAL</td>
            <td className={cell} />
            <td className={cell} />
            <td className={cell} />
            <td className={cell} />
            <td className={`${cell} text-right font-bold`}>{money2(pr.total_cost || total)}</td>
          </tr>
          <tr style={{ background: GREY }}>
            <td colSpan={7} className={`${cell} h-14 align-top italic`}>
              Special instructions/specification: {pr.special_instruction || ""}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Sign-off */}
      <div className="mt-5 border border-black text-[13px] break-inside-avoid">
        {signers.map((s, i) => (
          <div key={s.label} className={i ? "border-t border-black" : ""}>
            <p className="px-1.5 pt-0.5 font-bold">{s.label}</p>
            <div className="grid grid-cols-[38%_44%_18%] px-1.5 pb-0.5 pt-2">
              <span><span className="font-bold">Name:</span>&nbsp; {s.who}</span>
              <span className="font-bold">Signature:</span>
              <span><span className="font-bold">Date:</span>&nbsp; {s.date && (i === 0 || s.who) ? shortDate(s.date) : ""}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
