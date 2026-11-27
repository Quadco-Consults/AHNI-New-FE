"use client";

import { expenseFactors, expenseKind, expenseName } from "@/features/procurement/utils/memoDisplay";

// The memo's expense lines as the AHNi expense sheet prints them:
// Quantity × # of days × # of Facility × # Frequency × Unit cost = Total cost.
const money = (v: any) => (Number(v) || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function MemoExpenseTable({ expenses }: { expenses: any[] }) {
  const lines = expenses || [];
  const total = lines.reduce((sum, e) => sum + (Number(e?.total_cost ?? e?.amount) || 0), 0);
  const th = "border border-black px-2 py-1 text-center font-bold";
  const td = "border border-black px-2 py-1";
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-blue-200">
          <th className={`${th} text-left`}>Expense Item</th>
          <th className={th}>UOM</th>
          <th className={th}>Quantity</th>
          <th className={th}># of days</th>
          <th className={th}># of Facility</th>
          <th className={th}># Frequency</th>
          <th className={th}>Unit cost (₦)</th>
          <th className={th}>Total Cost (₦)</th>
        </tr>
      </thead>
      <tbody>
        {lines.length === 0 ? (
          <tr>
            <td colSpan={8} className={`${td} text-center text-gray-600`}>No expense lines on this memo.</td>
          </tr>
        ) : (
          lines.map((e, i) => {
            const f = expenseFactors(e);
            return (
              <tr key={e?.id || i}>
                <td className={td}>
                  {expenseName(e)} <span className="text-[10px] text-gray-500 print:text-black">({expenseKind(e)})</span>
                </td>
                <td className={`${td} text-center`}>{e?.item_detail?.uom || e?.uom || (e?.is_service ? "Person" : "Unit")}</td>
                <td className={`${td} text-right`}>{f.quantity.toLocaleString()}</td>
                <td className={`${td} text-right`}>{f.days}</td>
                <td className={`${td} text-right`}>{f.facility}</td>
                <td className={`${td} text-right`}>{f.frequency}</td>
                <td className={`${td} text-right`}>{money(e?.unit_cost)}</td>
                <td className={`${td} text-right`}>{money(e?.total_cost ?? e?.amount)}</td>
              </tr>
            );
          })
        )}
        <tr className="bg-green-200 font-bold">
          <td colSpan={7} className={td}>OVERALL TOTAL</td>
          <td className={`${td} text-right`}>₦ {money(total)}</td>
        </tr>
      </tbody>
    </table>
  );
}
