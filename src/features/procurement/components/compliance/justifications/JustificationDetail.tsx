"use client";

/**
 * A procurement justification with its status timeline and the workflow actions: submit,
 * Director of Operations review (supplementary order memo, Manual 4.12), Managing Director
 * approval, and rejection.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import GoBack from "@/components/GoBack";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LoadingSpinner } from "@/components/Loading";
import {
  JUSTIFICATION_TYPES,
  ProcurementJustification,
  justificationTypeLabel,
  problemsOf,
  useDeleteJustification,
  useJustification,
  useJustificationAction,
  useProcurementRole,
  useRecordOptions,
  useVendorOptions,
} from "@/features/procurement/controllers/complianceController";
import { PolicyProblems, ReasonButton, SectionCard, StatusBadge, fmtDate, fmtDateTime } from "../ComplianceUi";
import { submitBlockers } from "./JustificationForm";

type Step = { label: string; done: boolean; failed?: boolean; when?: string | null; who?: string | null; note?: string | null };

function timeline(j: ProcurementJustification): Step[] {
  const supplementary = j.justification_type === "SUPPLEMENTARY_ORDER";
  const steps: Step[] = [
    { label: "Drafted", done: true, when: j.created_datetime, who: j.requested_by_name },
    { label: "Submitted to the Managing Director", done: !!j.submitted_at, when: j.submitted_at, who: j.requested_by_name },
  ];
  if (supplementary || j.reviewed_at) {
    steps.push({
      label: "Reviewed by the Director of Operations (Manual 4.12)",
      done: !!j.reviewed_at,
      when: j.reviewed_at,
      who: j.reviewed_by_name,
    });
  }
  if (j.status === "REJECTED") {
    steps.push({ label: "Rejected", done: true, failed: true, note: j.decision_comments });
  } else {
    steps.push({
      label: "Approved by the Managing Director",
      done: j.status === "APPROVED",
      when: j.approved_at,
      who: j.approved_by_name,
      note: j.status === "APPROVED" ? j.decision_comments : null,
    });
  }
  return steps;
}

export default function JustificationDetail({ id }: { id: string }) {
  const router = useRouter();
  const { data: j, isLoading, error } = useJustification(id);
  const role = useProcurementRole();
  const act = useJustificationAction();
  const del = useDeleteJustification();
  const [comments, setComments] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const { data: vendors = [] } = useVendorOptions();
  const { data: prs = [] } = useRecordOptions("purchase-request");
  const { data: sols = [] } = useRecordOptions("solicitations");
  const { data: pos = [] } = useRecordOptions("purchase-order");

  if (isLoading) return <LoadingSpinner />;
  if (error || !j) return <PolicyProblems problems={[(error as Error)?.message || "This justification could not be loaded."]} title="Not available" />;

  const supplementary = j.justification_type === "SUPPLEMENTARY_ORDER";
  const editable = j.status === "DRAFT" || j.status === "REJECTED";
  const ownRequest = !!role.userId && role.userId === j.requested_by;
  const typeInfo = JUSTIFICATION_TYPES.find((t) => t.value === j.justification_type);
  const pr = prs.find((p: any) => p.id === j.purchase_request);
  const sol = sols.find((s: any) => s.id === j.solicitation);
  const po = pos.find((p: any) => p.id === j.purchase_order);
  const vendor = vendors.find((v) => v.id === j.vendor);

  const run = async (action: string, payload?: Record<string, any>, done?: string) => {
    setProblems([]);
    try {
      const res = await act.mutateAsync({ id: j.id, action, payload });
      toast.success(res.message || done || "Done.");
      setComments("");
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  const blockers = submitBlockers(j);
  const submitReason = !editable
    ? `It is ${j.status.toLowerCase()}.`
    : blockers.length
    ? blockers.join(" ")
    : null;
  const reviewReason =
    j.status !== "SUBMITTED"
      ? "Only a submitted memo is reviewed."
      : j.reviewed_at
      ? "Already reviewed."
      : !role.isManagement
      ? "Only management (the Director of Operations) reviews procurement memos (Manual 4.12)."
      : null;
  const approveReason =
    j.status !== "SUBMITTED"
      ? "Only a submitted justification can be approved."
      : !role.isMD
      ? "Only the Managing Director approves this justification (Manual 4.5.4, 4.5.5, 4.12, 4.23, 4.24)."
      : ownRequest
      ? "You cannot approve a justification you raised."
      : supplementary && !j.reviewed_at
      ? "The Director of Operations reviews a supplementary order memo before the MD approves it (Manual 4.12)."
      : null;
  const rejectReason =
    j.status !== "SUBMITTED"
      ? "Only a submitted justification can be rejected."
      : !(role.isMD || role.isManagement)
      ? "Only the Managing Director or the reviewing director can reject this justification."
      : !comments.trim()
      ? "Write the reason for rejecting in the comments box."
      : null;

  const steps = timeline(j);

  return (
    <div className="space-y-5 p-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <GoBack />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-gray-900">{j.title}</h1>
              <StatusBadge status={j.status} />
            </div>
            <p className="text-sm text-gray-500">{justificationTypeLabel(j.justification_type)}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {editable && (
            <>
              <Link href={`/dashboard/procurement/compliance/justifications/${j.id}/edit`}>
                <Button variant="outline">Edit</Button>
              </Link>
              <Button
                variant="outline"
                className="text-red-700"
                disabled={del.isPending}
                onClick={async () => {
                  if (!window.confirm("Delete this draft justification?")) return;
                  try {
                    await del.mutateAsync(j.id);
                    toast.success("Justification deleted.");
                    router.push("/dashboard/procurement/compliance/justifications");
                  } catch (e) {
                    setProblems(problemsOf(e));
                  }
                }}
              >
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      <PolicyProblems problems={problems} title="The action was refused" onDismiss={() => setProblems([])} />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <SectionCard title="Justification" subtitle={typeInfo?.help}>
            <dl className="grid gap-3 text-sm">
              <div>
                <dt className="text-gray-500">Reason</dt>
                <dd className="whitespace-pre-wrap text-gray-900">{j.reason}</dd>
              </div>
              {j.waived_rules && (
                <div>
                  <dt className="text-gray-500">Procurement rule(s) set aside</dt>
                  <dd className="whitespace-pre-wrap text-gray-900">{j.waived_rules}</dd>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {j.purchase_request && (
                  <div>
                    <dt className="text-gray-500">Purchase request</dt>
                    <dd>
                      <Link className="text-blue-700 underline" href={`/dashboard/procurement/purchase-request/${j.purchase_request}/details`}>
                        {pr?.ref_number || "Open"}
                      </Link>
                    </dd>
                  </div>
                )}
                {j.solicitation && (
                  <div>
                    <dt className="text-gray-500">Solicitation</dt>
                    <dd>
                      <Link className="text-blue-700 underline" href={`/dashboard/procurement/solicitation-management/rfq/${j.solicitation}`}>
                        {sol?.rfq_id || sol?.title || "Open"}
                      </Link>
                    </dd>
                  </div>
                )}
                {j.purchase_order && (
                  <div>
                    <dt className="text-gray-500">{supplementary ? "Original purchase order" : "Purchase order"}</dt>
                    <dd>
                      <Link className="text-blue-700 underline" href={`/dashboard/procurement/purchase-order/${j.purchase_order}/details`}>
                        {po?.purchase_order_number || "Open"}
                      </Link>
                    </dd>
                  </div>
                )}
                {j.vendor && (
                  <div>
                    <dt className="text-gray-500">Proposed supplier</dt>
                    <dd className="text-gray-900">{vendor?.company_name || j.vendor}</dd>
                  </div>
                )}
                {j.justification_type === "NOTE_TO_FILE" && (
                  <div>
                    <dt className="text-gray-500">Deviation happened on</dt>
                    <dd className="text-gray-900">{fmtDate(j.incident_date)}</dd>
                  </div>
                )}
              </div>
              {["SINGLE_SOURCE", "EMERGENCY_HUMANITARIAN", "EMERGENCY_OPERATIONAL"].includes(j.justification_type) && (
                <div className="text-gray-700">
                  Not due to poor planning: <span className="font-medium">{j.not_due_to_poor_planning ? "confirmed" : "not confirmed"}</span>
                </div>
              )}
              {j.justification_type === "NOTE_TO_FILE" && (
                <div className="text-gray-700">
                  Unintentional and unavoidable: <span className="font-medium">{j.unintentional_deviation ? "confirmed" : "not confirmed"}</span>
                </div>
              )}
              {j.supporting_document && (
                <a href={j.supporting_document} target="_blank" rel="noreferrer" className="text-blue-700 underline">
                  Supporting document
                </a>
              )}
            </dl>
          </SectionCard>

          <SectionCard title="Decision" subtitle="Comments are recorded with the decision; a rejection needs them.">
            <div className="space-y-4">
              <Textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Comments" />
              <div className="flex flex-wrap gap-4">
                <ReasonButton disabledReason={submitReason} onClick={() => run("submit", undefined, "Justification submitted.")}>
                  Submit to the MD
                </ReasonButton>
                {supplementary && (
                  <ReasonButton variant="outline" disabledReason={reviewReason} onClick={() => run("review", undefined, "Justification reviewed.")}>
                    Review (Director of Operations)
                  </ReasonButton>
                )}
                <ReasonButton
                  className="bg-green-700 hover:bg-green-800"
                  disabledReason={approveReason}
                  onClick={() => run("approve", { comments }, "Justification approved.")}
                >
                  Approve (MD)
                </ReasonButton>
                <ReasonButton variant="destructive" disabledReason={rejectReason} onClick={() => run("reject", { comments }, "Justification rejected.")}>
                  Reject
                </ReasonButton>
              </div>
            </div>
          </SectionCard>
        </div>

        <SectionCard title="Status">
          <ol className="space-y-4">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                {s.failed ? (
                  <XCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
                ) : s.done ? (
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green-600" />
                ) : (
                  <Circle size={18} className="mt-0.5 shrink-0 text-gray-300" />
                )}
                <div className="text-sm">
                  <p className={s.done ? "font-medium text-gray-900" : "text-gray-500"}>{s.label}</p>
                  {(s.who || s.when) && s.done && (
                    <p className="text-xs text-gray-500">
                      {s.who}
                      {s.who && s.when ? ", " : ""}
                      {s.when ? fmtDateTime(s.when) : ""}
                    </p>
                  )}
                  {s.note && <p className="mt-1 whitespace-pre-wrap text-xs text-gray-700">{s.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        </SectionCard>
      </div>
    </div>
  );
}
