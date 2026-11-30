"use client";

/**
 * A sub-grant modification's status, with Approve / Reject while it is pending. Only the sub-grant's
 * grant administrator can act (the server checks); approving makes the change on the sub-grant
 * (budget or end date).
 */
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";

const errorOf = (e: any) => {
  const d = e?.response?.data;
  const errs = d?.errors;
  if (errs && typeof errs === "object") {
    const first: any = Object.values(errs).flat()[0];
    if (first) return String(first?.detail || first);
  }
  return d?.message || d?.detail || "The request failed.";
};

const STYLE: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  APPROVED: "bg-green-50 text-green-700 border-green-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
};

export default function ModificationStatusCell({ modification }: { modification: any }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const status: string = modification?.status || "PENDING";
  const base = `/contract-grants/sub-grants/${modification?.sub_grant}/modifications/${modification?.id}/`;

  const act = async (action: "approve" | "reject") => {
    const body: any = action === "reject" ? { reason } : {};
    if (action === "reject" && !reason.trim()) {
      toast.error("Give the reason for rejecting");
      return;
    }
    setBusy(true);
    try {
      await AxiosWithToken.post(`${base}${action}/`, body);
      toast.success(action === "approve" ? "Modification approved - the sub-grant has been updated" : "Modification rejected");
      setRejecting(false);
      setReason("");
      queryClient.invalidateQueries();
    } catch (e) {
      toast.error(errorOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <span className={`w-fit rounded-full border px-2 py-0.5 text-xs ${STYLE[status] || ""}`}>
        {status.charAt(0) + status.slice(1).toLowerCase()}
      </span>
      {status === "APPROVED" && modification?.applied_to_sub_grant === false && (
        <span className="text-[10px] text-gray-500">recorded (no change to budget or dates)</span>
      )}
      {status === "REJECTED" && modification?.rejection_reason && (
        <span className="text-[10px] text-gray-500">{modification.rejection_reason}</span>
      )}
      {status === "PENDING" && modification?.sub_grant && !rejecting && (
        <div className="flex gap-1">
          <Button size="sm" className="h-7 px-2 text-xs" disabled={busy} onClick={() => act("approve")}>Approve</Button>
          <Button size="sm" variant="outline" className="h-7 border-red-400 px-2 text-xs text-red-600" disabled={busy} onClick={() => setRejecting(true)}>Reject</Button>
        </div>
      )}
      {status === "PENDING" && rejecting && (
        <div className="flex flex-col gap-1">
          <input className="h-7 rounded border px-2 text-xs" placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-1">
            <Button size="sm" variant="outline" className="h-7 border-red-400 px-2 text-xs text-red-600" disabled={busy || !reason.trim()} onClick={() => act("reject")}>Confirm reject</Button>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setRejecting(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}
