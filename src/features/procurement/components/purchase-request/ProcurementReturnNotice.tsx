"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { problemsOf, useProcurementDecision } from "@/features/procurement/controllers/complianceController";

// What the requester sees once procurement has received the approved request: accepted, or returned
// with the reason and a way to send it back when it is complete.
export default function ProcurementReturnNotice({ pr, prId }: { pr: any; prId: string }) {
  const decide = useProcurementDecision(prId);
  if (!pr || String(pr.status || "").toLowerCase() !== "approved") return null;
  const when = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "");
  if (pr.procurement_status === "ACCEPTED") {
    return (
      <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900 print:hidden">
        Accepted by procurement on {when(pr.procurement_accepted_at)}. Procurement is in progress.
      </div>
    );
  }
  if (pr.procurement_status !== "RETURNED") return null;
  const resubmit = async () => {
    try {
      await decide.mutateAsync({ decision: "resubmit" });
      toast.success("Sent back to procurement.");
    } catch (e) {
      toast.error(problemsOf(e).join(" ") || "Could not send it back.");
    }
  };
  return (
    <div className="mb-4 space-y-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 print:hidden">
      <p className="font-semibold">Returned by procurement on {when(pr.procurement_status_at)}</p>
      <p>{pr.procurement_return_reason}</p>
      <p className="text-xs">Make the corrections (for example attach the specification), then send it back to procurement.</p>
      <Button size="sm" onClick={resubmit} disabled={decide.isPending}>{decide.isPending ? "Sending..." : "Send back to procurement"}</Button>
    </div>
  );
}
