"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

export type RfpAward = {
  cba: string;
  rfp_number: string | null;
  title: string | null;
  vendor: string | null;
  vendor_name: string | null;
  contract_value: string | null;
  location: string | null;
  memo: { id: string; ref_number: string; subject: string } | null;
  due_diligence_problems: string[];
};

export const useRfpAwardsAwaitingContract = () =>
  useQuery<RfpAward[]>({
    queryKey: ["rfp-awards-awaiting-contract"],
    queryFn: async () => {
      const r = await AxiosWithToken.get("/contract-grants/rfp-awards-awaiting-contract/");
      const d = r.data?.data ?? r.data;
      return Array.isArray(d) ? d : [];
    },
    refetchOnWindowFocus: false,
  });

const naira = (v: any) =>
  `NGN ${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Approved RFP awards (bid analyses) that Contracts & Grants still has to turn into a contract / SLA
 * (Manual 4.6.3, 4.13). */
export default function RfpAwardsAwaitingContract() {
  const { data = [] } = useRfpAwardsAwaitingContract();
  if (!data.length) return null;
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-3">
      <div>
        <h3 className="font-semibold text-amber-900">RFP awards waiting for a contract ({data.length})</h3>
        <p className="text-sm text-amber-800">
          The bid analysis is approved; prepare the contract or SLA with the awarded supplier.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-amber-900">
              <th className="p-2">RFP</th>
              <th className="p-2">Supplier</th>
              <th className="p-2 text-right">Awarded sum</th>
              <th className="p-2">Due diligence</th>
              <th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {data.map((a) => (
              <tr key={a.cba} className="border-t border-amber-200">
                <td className="p-2">
                  <div className="font-medium">{a.rfp_number}</div>
                  <div className="text-gray-700">{a.title}</div>
                </td>
                <td className="p-2">{a.vendor_name}</td>
                <td className="p-2 text-right">{naira(a.contract_value)}</td>
                <td className="p-2">
                  {a.due_diligence_problems?.length ? (
                    <span className="text-red-700">{a.due_diligence_problems.join(" ")}</span>
                  ) : (
                    <span className="text-green-700">Clear</span>
                  )}
                </td>
                <td className="p-2 text-right">
                  <Link href={`/dashboard/c-and-g/agreements/create?cba=${a.cba}`}
                    className="inline-block rounded-md bg-primary px-3 py-1.5 text-white">
                    Prepare contract
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
