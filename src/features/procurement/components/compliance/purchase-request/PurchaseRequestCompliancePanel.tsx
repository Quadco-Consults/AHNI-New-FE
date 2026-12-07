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

const MODES: [string, string][] = [
  ["LOCAL_PROCUREMENT", "Local Procurement"], ["INTERNATIONAL_PROCUREMENT", "International Procurement"],
  ["CONTRACTED_SERVICE", "Contracted Service (SLA)"], ["DIRECT_CONTRACTING", "Direct Contracting/Single Source"],
  ["SOLE_SOURCE", "Sole Source"],
];
const METHODS: [string, string][] = [
  ["ICB", "International Competitive Bidding"], ["ILCB", "International Limited Competitive Bidding"],
  ["NCB", "National Competitive Bidding"], ["NLCB", "National Limited Competitive Bidding"],
  ["NATIONAL_SHOPPING", "National Shopping"], ["LOCAL_SHOPPING", "Local Shopping"], ["MICRO_PURCHASE", "Micro Purchase"],
  ["SINGLE_SOURCE", "Single Source"], ["SOLE_SOURCE", "Sole Source"], ["RFQ", "Request for Quotation"],
  ["RFP", "Request for Proposal"],
];
const labelOf = (list: [string, string][], v?: string) => list.find(([k]) => k === v)?.[1] || "";
const selectCls = "w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm";

// Filled in by the Procurement Unit once it receives the approved purchase request.
function ProcurementDetails({ pr, prId }: { pr: any; prId: string }) {
  const patch = usePatchPurchaseRequest(prId);
  const approved = String(pr?.status || "").toLowerCase() === "approved";
  const initial = () => ({
    procurement_plan_reference: pr?.procurement_plan_reference || "",
    procurement_start_date: pr?.procurement_start_date || "",
    mode_of_procurement: pr?.mode_of_procurement || "",
    procurement_method: pr?.procurement_method || "",
  });
  const [form, setForm] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  useEffect(() => setForm(initial()), [pr?.procurement_plan_reference, pr?.procurement_start_date, pr?.mode_of_procurement, pr?.procurement_method]);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const save = async () => {
    setProblems([]);
    try {
      await patch.mutateAsync(form);
      toast.success("Procurement details saved.");
      setEditing(false);
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };
  const rows: [string, string][] = [
    ["Procurement plan reference", form.procurement_plan_reference],
    ["Procurement start date", form.procurement_start_date],
    ["Mode of procurement", labelOf(MODES, form.mode_of_procurement)],
    ["Procurement method", labelOf(METHODS, form.procurement_method)],
  ];
  return (
    <SectionCard
      title={<span className="flex items-center gap-2"><ClipboardList size={16} /> Procurement details</span>}
      subtitle={approved ? "Completed by the Procurement Unit for this approved request." : "Completed by the Procurement Unit once the request is approved."}
      actions={approved && !editing ? (
        <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
          {rows.some(([, v]) => v) ? "Edit" : "Add details"}
        </Button>
      ) : null}
    >
      <PolicyProblems problems={problems} title="Not saved" />
      {editing ? (
        <div className="grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
          <label className="space-y-1"><span className="font-medium">Procurement plan reference</span>
            <input className={selectCls} value={form.procurement_plan_reference} placeholder="e.g. PHO/OODC/1.1"
                   onChange={(e) => set("procurement_plan_reference", e.target.value)} /></label>
          <label className="space-y-1"><span className="font-medium">Procurement start date</span>
            <input type="date" className={selectCls} value={form.procurement_start_date}
                   onChange={(e) => set("procurement_start_date", e.target.value)} /></label>
          <label className="space-y-1"><span className="font-medium">Mode of procurement</span>
            <select className={selectCls} value={form.mode_of_procurement} onChange={(e) => set("mode_of_procurement", e.target.value)}>
              <option value="">Select...</option>
              {MODES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></label>
          <label className="space-y-1"><span className="font-medium">Procurement method</span>
            <select className={selectCls} value={form.procurement_method} onChange={(e) => set("procurement_method", e.target.value)}>
              <option value="">Select...</option>
              {METHODS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></label>
          <div className="flex gap-2 md:col-span-2">
            <Button size="sm" onClick={save} disabled={patch.isPending}>{patch.isPending ? "Saving..." : "Save"}</Button>
            <Button size="sm" variant="outline" onClick={() => { setForm(initial()); setEditing(false); }}>Cancel</Button>
          </div>
        </div>
      ) : (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm md:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <dt className="font-medium text-gray-900">{k}:</dt>
              <dd className="text-gray-700">{v || "Not yet recorded"}</dd>
            </div>
          ))}
        </dl>
      )}
    </SectionCard>
  );
}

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

      <ProcurementDetails pr={pr} prId={prId} />

      {String(pr.status || "").toLowerCase() === "approved" && <ProcurementBandPanel purchaseRequestId={prId} />}

      <LinkedJustifications purchaseRequest={prId} />
    </div>
  );
}
