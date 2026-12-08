"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

/**
 * The EA's total and its travel advance, as on AHNi's EA form ("Travel Advance? Yes/No %", Total,
 * Advance %, Total Adv). The traveller asks for it on the travel request; once the EA is approved,
 * Finance raises the advance here and pays it under Finance > Payment Disbursements.
 */

const naira = (v: any) =>
  `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const STATUS: Record<string, { label: string; cls: string }> = {
  NOT_REQUESTED: { label: "Not raised yet", cls: "bg-gray-100 text-gray-700" },
  PENDING: { label: "Raised, waiting for payment", cls: "bg-amber-100 text-amber-800" },
  PAID: { label: "Paid", cls: "bg-green-100 text-green-800" },
  REJECTED: { label: "Rejected", cls: "bg-red-100 text-red-800" },
};

export default function TravelAdvanceCard({ ea }: { ea: any }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  let me: any = null;
  try { me = JSON.parse(localStorage.getItem("user") || "null"); } catch { /* signed out */ }
  const isFinance = !!me?.is_superuser || /finance/i.test(String(me?.department?.name || me?.department || ""));

  const requested = !!ea?.is_travel_advances_dependent;
  const status = String(ea?.advance_payment_status || "NOT_REQUESTED");
  const canRaise = isFinance && requested && ["APPROVED", "AUTHORIZED"].includes(String(ea?.status)) && status === "NOT_REQUESTED";

  const raise = async () => {
    setBusy(true);
    try {
      await AxiosWithToken.post(`admins/authorization/expenses/${ea.id}/request-advance/`, {});
      toast.success("Travel advance raised. Pay it under Finance > Payment Disbursements.");
      qc.invalidateQueries();
    } catch (e: any) {
      const d = e?.response?.data;
      toast.error(d?.detail || d?.message || (Array.isArray(d) ? d[0] : null) || "The advance could not be raised.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <h3 className="text-xl font-semibold text-gray-900">Total and travel advance</h3>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div><p className="text-gray-500">EA total</p><p className="text-lg font-semibold">{naira(ea?.total_amount)}</p></div>
          <div><p className="text-gray-500">Travel advance?</p><p className="text-lg font-semibold">{requested ? "Yes" : "No"}</p></div>
          {requested && (
            <>
              <div><p className="text-gray-500">Advance %</p><p className="text-lg font-semibold">{Number(ea?.travel_advance_percentage || 0)}%</p></div>
              <div><p className="text-gray-500">Advance</p><p className="text-lg font-semibold">{naira(ea?.advance_amount)}</p></div>
            </>
          )}
        </div>
        {requested && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge className={STATUS[status]?.cls || ""}>{STATUS[status]?.label || status}</Badge>
            {canRaise && (
              <Button onClick={raise} disabled={busy}>{busy ? "Raising..." : "Raise travel advance"}</Button>
            )}
          </div>
        )}
        {requested && status === "NOT_REQUESTED" && !["APPROVED", "AUTHORIZED"].includes(String(ea?.status)) && (
          <p className="text-gray-500">Finance raises the advance once this expense authorization is approved.</p>
        )}
      </CardContent>
    </Card>
  );
}
