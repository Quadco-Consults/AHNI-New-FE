"use client";

import { expenseFactors, expenseName } from "@/features/procurement/utils/memoDisplay";

// The memo's expense lines as AHNi's expense sheet prints them: light-blue heading row, a peach row
// with the naira signs, Quantity x # of days x # of Facility x # Frequency x Unit cost = Total Cost,
// and the green OVERALL TOTAL.
const BLUE = "#b8cce4";
const PEACH = "#f8cbad";
const GREEN = "#92d050";
const whole = (v: any) => (Number(v) || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 });
const money = (v: any) => (Number(v) || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function MemoExpenseTable({ expenses }: { expenses: any[] }) {
  const lines = expenses || [];
  const total = lines.reduce((sum, e) => sum + (Number(e?.total_cost ?? e?.amount) || 0), 0);
  const cell = "border border-black px-1.5 py-0.5";
  return (
    <table className="w-full border-collapse text-[12.5px]">
      <colgroup>
        <col style={{ width: "38%" }} />
        <col style={{ width: "9%" }} />
        <col style={{ width: "8%" }} />
        <col style={{ width: "10%" }} />
        <col style={{ width: "10%" }} />
        <col style={{ width: "10%" }} />
        <col style={{ width: "15%" }} />
      </colgroup>
      <thead>
        <tr style={{ background: BLUE }}>
          <th className={`${cell} text-left align-bottom font-bold`}>Expense Item</th>
          <th className={`${cell} text-right align-bottom font-bold`}>Quantity</th>
          <th className={`${cell} text-center align-bottom font-bold`}># of days</th>
          <th className={`${cell} text-center align-bottom font-bold`}># of Facility</th>
          <th className={`${cell} text-center align-bottom font-bold`}># Frequency</th>
          <th className={`${cell} text-center align-bottom font-bold`}>Unit cost</th>
          <th className={`${cell} text-center align-bottom font-bold`}>Total Cost</th>
        </tr>
        <tr style={{ background: PEACH }}>
          <th className={cell} />
          <th className={cell} />
          <th className={cell} />
          <th className={cell} />
          <th className={cell} />
          <th className={`${cell} text-right font-bold`}>₦</th>
          <th className={`${cell} text-right font-bold`}>₦</th>
        </tr>
      </thead>
      <tbody>
        {lines.length === 0 ? (
          <tr>
            <td colSpan={7} className={`${cell} h-6`} />
          </tr>
        ) : (
          lines.map((e, i) => {
            const f = expenseFactors(e);
            return (
              <tr key={e?.id || i} className="break-inside-avoid">
                <td className={cell}>{expenseName(e)}</td>
                <td className={`${cell} text-right`}>{f.quantity.toLocaleString()}</td>
                <td className={`${cell} text-right`}>{f.days}</td>
                <td className={`${cell} text-right`}>{f.facility}</td>
                <td className={`${cell} text-right`}>{f.frequency}</td>
                <td className={`${cell} text-right`}>{whole(e?.unit_cost)}</td>
                <td className={`${cell} text-right`}>{money(e?.total_cost ?? e?.amount)}</td>
              </tr>
            );
          })
        )}
        <tr style={{ background: GREEN }} className="font-bold">
          <td className={cell}>OVERALL TOTAL</td>
          <td className={cell} colSpan={5} />
          <td className={`${cell} text-right`}>₦ &nbsp;{money(total)}</td>
        </tr>
      </tbody>
    </table>
  );
}
