"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useApiGet } from "@/lib/apiResource";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

// Tax deducted on paid vouchers that has no withholding record: recording is skipped while the tax type or
// tax authority is not set up, so the tax could never be remitted. Shows them and records them once set up.
export default function MissingWithholdings() {
  const qc = useQueryClient();
  const q = useApiGet<any>("finance/tax-withholdings/not-recorded/");
  const [busy, setBusy] = useState(false);
  const rows: any[] = q.data?.results ?? [];
  if (!rows.length) return null;
  const needs = Array.from(new Set(rows.flatMap((r) => (r.missing_setup ?? []).map((m: string) => `${r.tax} ${m}`))));
  const naira = (v: any) => `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;

  const record = async () => {
    setBusy(true);
    try {
      const res = await AxiosWithToken.post("finance/tax-withholdings/record-missing/");
      toast.success(res.data?.data?.message || "Recorded.");
      qc.invalidateQueries();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || e?.response?.data?.detail || "Could not record them.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
      <p className="font-semibold text-amber-900">
        Tax deducted on {rows.length} paid voucher line(s) is not recorded ({naira(q.data?.total_amount)}), so it
        cannot be remitted yet.
      </p>
      <ul className="mt-2 list-disc pl-5 text-amber-900">
        {rows.slice(0, 6).map((r) => (
          <li key={`${r.voucher_id}-${r.tax}`}>
            {r.voucher_number} ({r.payee}): {r.tax}{r.rate != null ? ` ${r.rate}%` : ""} {naira(r.amount)}
            {r.missing_setup?.length ? ` - needs a ${r.missing_setup.join(" and a ")}` : ""}
          </li>
        ))}
      </ul>
      {needs.length > 0 && (
        <p className="mt-2 text-amber-900">
          Set up {needs.join(", ")} under{" "}
          <Link href="/dashboard/finance/tax-types" className="underline">Tax Types</Link> and{" "}
          <Link href="/dashboard/finance/tax-authorities" className="underline">Tax Authorities</Link>, then record them.
        </p>
      )}
      <Button size="sm" className="mt-3" onClick={record} disabled={busy}>
        {busy ? "Recording..." : "Record these withholdings"}
      </Button>
    </div>
  );
}
