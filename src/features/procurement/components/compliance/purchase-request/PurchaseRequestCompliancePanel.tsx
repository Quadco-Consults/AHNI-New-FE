"use client";

/**
 * A purchase request against the procurement manual: whether it is on the procurement plan
 * (Manual 4.3, flagged not refused) with its off-plan justification, its 4.22 band, and the
 * justifications recorded for it.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useGetPurchaseRequestById } from "@/features/procurement/controllers/purchaseRequestController";
import { problemsOf, usePatchPurchaseRequest } from "@/features/procurement/controllers/complianceController";
import ProcurementBandPanel from "../ProcurementBandPanel";
import { PolicyProblems, SectionCard, StatusBadge } from "../ComplianceUi";
import { LinkedJustifications } from "../justifications/JustificationList";

type PlanStatus = {
  on_plan: boolean;
  lines_off_plan: string[];
  plan_reference: string | null;
  justification_recorded: boolean;
  flagged: boolean;
  message: string | null;
};

export default function PurchaseRequestCompliancePanel({ prId }: { prId: string }) {
  const { data } = useGetPurchaseRequestById(prId, !!prId);
  const pr: any = (data as any)?.data;
  const plan: PlanStatus | undefined = pr?.procurement_plan_status;
  const patch = usePatchPurchaseRequest(prId);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [problems, setProblems] = useState<string[]>([]);

  useEffect(() => setText(pr?.off_plan_justification || ""), [pr?.off_plan_justification]);

  if (!pr) return null;

  const save = async () => {
    setProblems([]);
    try {
      await patch.mutateAsync({ off_plan_justification: text.trim() || null });
      toast.success("Off-plan justification saved.");
      setEditing(false);
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  const badge = !plan ? null : plan.on_plan ? (
    <StatusBadge status="APPROVED" label="On the procurement plan" />
  ) : plan.justification_recorded ? (
    <StatusBadge status="SUBMITTED" label="Off plan, justified" />
  ) : (
    <StatusBadge status="PENDING" label="Not on the procurement plan" />
  );

  return (
    <div className="mb-6 space-y-4 print:hidden">
      <SectionCard
        title={
          <span className="flex items-center gap-2">
            <ClipboardList size={16} /> Procurement plan (Manual 4.3)
          </span>
        }
        subtitle={plan?.plan_reference ? `Plan reference ${plan.plan_reference}` : "Purchases should come from the project procurement plan."}
        actions={badge}
      >
        <div className="space-y-3 text-sm">
          {plan?.message && <p className={plan.flagged ? "text-amber-800" : "text-gray-700"}>{plan.message}</p>}
          {plan && !plan.on_plan && plan.lines_off_plan?.length > 0 && (
            <p className="text-xs text-gray-600">
              {plan.lines_off_plan.length} line{plan.lines_off_plan.length === 1 ? " is" : "s are"} not linked to a procurement plan line.
            </p>
          )}
          {plan && !plan.on_plan && (
            <div className="space-y-2">
              <p className="font-medium text-gray-900">Off-plan justification</p>
              <PolicyProblems problems={problems} title="Not saved" />
              {editing ? (
                <>
                  <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Why the purchase is needed now and was not on the plan" />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={save} disabled={patch.isPending}>
                      {patch.isPending ? "Saving..." : "Save"}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
                      Cancel
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <p className="whitespace-pre-wrap text-gray-700">{pr.off_plan_justification || "None recorded."}</p>
                  <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                    {pr.off_plan_justification ? "Edit" : "Record justification"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </SectionCard>

      {String(pr.status || "").toLowerCase() === "approved" && <ProcurementBandPanel purchaseRequestId={prId} />}

      <LinkedJustifications purchaseRequest={prId} />
    </div>
  );
}
