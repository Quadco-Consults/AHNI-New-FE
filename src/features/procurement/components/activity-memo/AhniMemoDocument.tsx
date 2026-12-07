"use client";

import { format } from "date-fns";
import logoPng from "assets/imgs/logo.png";
import { memoDisplay, amountInWords } from "@/features/procurement/utils/memoDisplay";
import MemoPeople from "@/features/procurement/components/activity-memo/MemoPeople";
import MemoBudgetCheck from "@/features/procurement/components/activity-memo/MemoBudgetCheck";
import MemoExpenseTable from "@/features/procurement/components/activity-memo/MemoExpenseTable";
import MemoSignOff from "@/features/procurement/components/activity-memo/MemoSignOff";

/**
 * AHNi's activity memo as in AHNi's sample memo, used by every screen that shows a memo
 * (memo page, memo list preview, purchase request preview, final preview):
 *   MemoLetter       - the internal memo (page 1)
 *   MemoBudgetPage   - the Programs / Finance budget check (page 2)
 *   MemoExpenseSheet - the expense sheet (page 3)
 */

// AHNi's internal memo and expense sheet are set in Century Gothic.
export const MEMO_FONT = '"Century Gothic", CenturyGothic, "URW Gothic", "Avenir Next", Avenir, "Trebuchet MS", sans-serif';
const SHEET_BLUE = "#b8cce4";
const plain = (v?: string) => (v && v !== "N/A" ? v : "");
const ddmmyyyy = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : format(t, "dd/MM/yyyy");
};
const totalOf = (memo: any) => {
  const lines = memo?.expenses || [];
  const sum = lines.reduce((s: number, e: any) => s + (Number(e?.total_cost ?? e?.amount) || 0), 0);
  return sum || Number(memo?.activity_budget) || 0;
};

export function MemoLetter({ memo }: { memo: any }) {
  if (!memo) return null;
  const memoData = memo;
  const md = memoDisplay(memo);
  const memoTotal = totalOf(memo);
  return (
    <>
            {/* AHNi internal memo (laid out as AHNi's sample memo) */}
            <div className="bg-white border border-gray-200 rounded-lg px-12 py-10 page-break-avoid print:p-0 print:border-0" style={{ fontFamily: MEMO_FONT }}>
              <div className="flex items-end gap-12">
                <img src={(logoPng as any).src || logoPng} alt="AHNi" width={175} />
                <span className="mb-2 text-[17px] font-bold">Internal Memo</span>
              </div>

              <div className="mt-8">
                <MemoPeople memo={memoData} />
              </div>

              <div className="mt-8 space-y-0.5 text-[14px]">
                <p className="font-bold">
                  Budget Line #: {plain(md.budgetLine)}<span className="ml-10">FCO#: {plain(md.fco)}</span>
                </p>
                <p><span className="font-bold">Module:</span> {plain(md.module)}</p>
                <p><span className="font-bold">Intervention:</span> {plain(md.intervention)}</p>
                <p className="font-bold">
                  Cost Grouping #: {plain(md.costGrouping)}<span className="ml-24">Cost Input #: {plain(md.costInput)}</span>
                </p>
              </div>

              <p className="mt-5 text-[14px]">
                <span className="font-bold">Date:</span> {ddmmyyyy(memoData.requested_date)}.
              </p>

              <p className="mt-5 text-[14px] font-bold">
                Subject: <span className="underline">{memoData.subject || ""}</span>
              </p>

              <div className="mt-1 space-y-4 text-justify text-[14px] leading-snug">
                {memoData.comment ? (
                  <div dangerouslySetInnerHTML={{ __html: memoData.comment.replace(/\n/g, '<br />') }} />
                ) : null}

                <p>
                  This is therefore a request to approve the sum of{" "}
                  <span className="font-bold">{amountInWords(memoTotal)} (₦{memoTotal.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} )</span>{" "}
                  only to be charged to {plain(md.budgetLineCode)} for immediate purchase of listed items/execution of activities for effective operations in the state.
                </p>

                <p>Please, attached is the activity budget for your review and approval.</p>

                <p>Thank you.</p>
              </div>
            </div>
    </>
  );
}

export function MemoBudgetPage({ memo }: { memo: any }) {
  if (!memo) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg px-12 py-10 print:p-0 print:border-0 print:break-before-page" style={{ fontFamily: MEMO_FONT }}>
      <MemoBudgetCheck memo={memo} />
    </div>
  );
}

export function MemoExpenseSheet({ memo }: { memo: any }) {
  if (!memo) return null;
  const memoData = memo;
  const md = memoDisplay(memo);
  const expensesData = memo?.expenses || [];
  return (
            <div className="bg-white px-6 py-6 print:p-0" style={{ fontFamily: MEMO_FONT }}>
              <table className="w-full border-collapse text-[13px]">
                <colgroup>
                  <col style={{ width: "38%" }} />
                  <col style={{ width: "62%" }} />
                </colgroup>
                <tbody>
                  <tr>
                    <td colSpan={2} className="border border-black px-2 py-2">
                      <img src={(logoPng as any).src || logoPng} alt="AHNi" width={165} />
                    </td>
                  </tr>
                  <tr style={{ background: SHEET_BLUE }}>
                    <td colSpan={2} className="border border-black px-1.5 py-0.5 font-bold">
                      Activity: {memoData.subject || md.activity}
                    </td>
                  </tr>
                  {[
                    ["Request Date:", ddmmyyyy(memoData.requested_date)],
                    ["Location:", memoData.location || plain(md.location)],
                    ["Duration:", plain(md.period)],
                    ["FCO #:", plain(md.fco)],
                  ].map(([k, v]) => (
                    <tr key={k} className="h-7">
                      <td className="border border-black px-1.5 font-bold">{k}</td>
                      <td className="border border-black px-1.5">{v}</td>
                    </tr>
                  ))}
                  <tr style={{ background: SHEET_BLUE }} className="h-5">
                    <td className="border border-black" />
                    <td className="border border-black" />
                  </tr>
                  <tr className="h-5"><td className="border border-black" /><td className="border border-black" /></tr>
                  {[
                    [["Module:", md.module], ["Intervention:", md.intervention]],
                    [["Budget Line #:", md.budgetLine], ["Cost Grouping #:", md.costGrouping]],
                    [["Cost Input #:", md.costInput], ["Funding Source:", md.fundingSource]],
                  ].map((pair, i) => (
                    <tr key={i} className="h-8">
                      {pair.map(([k, v]) => (
                        <td key={k as string} className="border border-black px-1.5">
                          <span className="font-bold">{k as string}</span> {plain(v as string)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              <MemoExpenseTable expenses={expensesData} />

              <MemoSignOff memo={memoData} />
            </div>
  );
}
