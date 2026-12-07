"use client";

import { memoDisplay } from "@/features/procurement/utils/memoDisplay";

// The memo's budget page: what the activity's budget line and FCO had, what is already expended or
// committed by other memos, and the balance. Programs and Finance sign it.
const money = (v: any) => (Number(v) || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function MemoBudgetCheck({ memo }: { memo: any }) {
  const d = memoDisplay(memo);
  const b = memo?.activity_details?.budget_check;
  const fcos: any[] = memo?.fconumber_details || [];
  const th = "border border-black px-2 py-1 text-left font-bold";
  const td = "border border-black px-2 py-1";
  const figures = b
    ? [money(b.budgeted), money(b.expended), money(b.balance)]
    : ["", "", ""];
  return (
    <div className="space-y-6 text-sm">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={`${th} bg-yellow-100`} colSpan={2}>To be completed by Programs</th>
            <th className={`${th} bg-green-100`} colSpan={3}>To be completed by Finance</th>
          </tr>
          <tr>
            <th className={th}>Budget Line</th>
            <th className={th}>Cost Grouping</th>
            <th className={th}>Budgeted for this activity (₦)</th>
            <th className={th}>Expended (₦) for this activity</th>
            <th className={th}>Balance (₦)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={td}>{d.budgetLine}</td>
            <td className={td}>{d.costGrouping}</td>
            {figures.map((v, i) => (
              <td key={i} className={`${td} text-right`}>{v}</td>
            ))}
          </tr>
        </tbody>
      </table>

      <div>
        <p className="mb-1 font-bold">FCO Charge Code</p>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={`${th} bg-yellow-100`} colSpan={2}>To be completed by Programs</th>
              <th className={`${th} bg-green-100`} colSpan={3}>To be completed by Finance</th>
            </tr>
            <tr>
              <th className={th}>FCO Code</th>
              <th className={th}>% Charged</th>
              <th className={th}>Budgeted (₦)</th>
              <th className={th}>Expended (₦)</th>
              <th className={th}>Balance (₦)</th>
            </tr>
          </thead>
          <tbody>
            {(fcos.length ? fcos : [null]).map((f, i) => (
              <tr key={i}>
                <td className={td}>{f ? (f.module_code || f.module_name) : "N/A"}</td>
                {/* one FCO carries the whole charge; a split between several is set by Finance */}
                <td className={`${td} text-right`}>{fcos.length === 1 ? "100%" : ""}</td>
                {(fcos.length === 1 ? figures : ["", "", ""]).map((v, j) => (
                  <td key={j} className={`${td} text-right`}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {b && Number(b.this_memo) > 0 && (
        <p className="text-xs text-gray-700 print:text-black">
          This memo requests ₦{money(b.this_memo)}; balance after it: ₦{money(b.balance_after)}.
        </p>
      )}

      <div className="grid grid-cols-2 gap-x-8 gap-y-6 pt-2">
        {["Programs Representative", "Finance Representative"].map((who) => (
          <div key={who} className="space-y-6">
            <p>Name of {who}: <span className="inline-block w-56 border-b border-black" /></p>
            <p>Signature of {who}: <span className="inline-block w-44 border-b border-black" /></p>
          </div>
        ))}
      </div>
    </div>
  );
}
