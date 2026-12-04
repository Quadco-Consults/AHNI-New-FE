"use client";

/** One framework agreement: terms, price list, ceiling use, and submit / MD approve / reject / terminate. */
import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RouteEnum } from "@/constants/RouterConstants";
import { problemsOf } from "@/lib/apiResource";
import { useProcurementRole } from "@/features/procurement/controllers/complianceController";
import {
  KV,
  NoteDialog,
  OkNote,
  PageHeader,
  ReasonButton,
  SectionCard,
  ServerProblems,
  StatusPill,
  Timeline,
  fmtDate,
  money,
} from "@/components/workflow/RecordUi";
import { FA_TONES, frameworkAgreements, isInForce } from "@/features/procurement/controllers/frameworkAgreementController";

type Decision = null | "approve" | "reject" | "terminate";

export default function FrameworkAgreementDetail() {
  const { id } = useParams() as { id: string };
  const { data: fa, isLoading, error } = frameworkAgreements.useOne(id);
  const act = frameworkAgreements.useAction();
  const role = useProcurementRole();
  const [problems, setProblems] = useState<string[]>([]);
  const [decision, setDecision] = useState<Decision>(null);

  const run = async (action: string, payload?: Record<string, any>) => {
    setProblems([]);
    try {
      const res = await act.mutateAsync({ id, action, payload });
      toast.success(res.message || "Done.");
    } catch (e) {
      setProblems(problemsOf(e));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (isLoading) return <p className="p-6 text-sm text-gray-500">Loading...</p>;
  if (error || !fa) return <p className="p-6 text-sm text-red-700">{(error as Error)?.message || "This agreement could not be loaded."}</p>;

  const busy = act.isPending ? "Working..." : null;
  const mine = !!role.userId && role.userId === fa.requested_by;
  const submitReason = !["DRAFT", "REJECTED"].includes(fa.status) ? "Only a draft agreement is submitted." : fa.items.length === 0 ? "List the goods or services with their agreed unit prices first." : busy;
  const decideReason =
    fa.status !== "SUBMITTED"
      ? "The Managing Director decides a submitted agreement."
      : !role.isMD
      ? "Only the Managing Director approves framework agreements."
      : mine
      ? "You raised this agreement, so you can't approve it."
      : busy;
  const terminateReason = fa.status !== "APPROVED" ? "Only an approved agreement can be terminated." : !role.isManagement ? "Management terminates framework agreements." : busy;
  const used = Number(fa.ceiling_amount) ? (Number(fa.ordered) / Number(fa.ceiling_amount)) * 100 : 0;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={RouteEnum.FRAMEWORK_AGREEMENTS}
        backLabel="All framework agreements"
        title={`${fa.agreement_number}: ${fa.title}`}
        status={<StatusPill status={fa.status} label={fa.status_display} tones={FA_TONES} />}
        subtitle={`${fa.vendor_name}, ${fa.category}. ${fmtDate(fa.start_date)} to ${fmtDate(fa.end_date)}.`}
        actions={
          <>
            {["DRAFT", "REJECTED"].includes(fa.status) && (
              <Link href={RouteEnum.EDIT_FRAMEWORK_AGREEMENT.replace(":id", fa.id)}>
                <Button variant="outline">Edit</Button>
              </Link>
            )}
            <Link href={RouteEnum.FRAMEWORK_AGREEMENT_DOCUMENT.replace(":id", fa.id)}>
              <Button variant="outline">Agreement summary</Button>
            </Link>
          </>
        }
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
      {fa.status === "REJECTED" && fa.decision_comment && <ServerProblems title="Rejected by the Managing Director" problems={[fa.decision_comment]} />}
      {isInForce(fa) && (
        <OkNote>
          In force. Purchase orders to {fa.vendor_name} can be raised as call-offs under {fa.agreement_number}: no new tender is needed, and prices must
          not exceed the agreed prices.
        </OkNote>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <SectionCard title="Ceiling">
            <div className="grid grid-cols-3 gap-4 text-sm">
              <KV k="Ceiling" v={money(fa.ceiling_amount, "NGN ")} />
              <KV k="Ordered" v={money(fa.ordered, "NGN ")} />
              <KV k="Remaining" v={money(fa.remaining, "NGN ")} />
            </div>
            <div className="mt-3 h-2 rounded bg-gray-100">
              <div className={`h-2 rounded ${used > 90 ? "bg-red-500" : "bg-blue-500"}`} style={{ width: `${Math.min(100, used)}%` }} />
            </div>
            <p className="mt-1 text-xs text-gray-500">{used.toFixed(1)}% of the ceiling ordered.</p>
          </SectionCard>
          <SectionCard title="Terms">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div className="sm:col-span-2">
                <KV k="Scope of work" v={fa.scope_of_work} />
              </div>
              <KV k="Delivery lead time" v={fa.delivery_lead_time} />
              <KV k="Delivery locations" v={fa.delivery_locations} />
              <KV k="Warranty" v={fa.warranty} />
              <KV k="Payment terms" v={fa.payment_terms} />
              <div className="sm:col-span-2">
                <KV k="Key terms" v={fa.key_terms} />
              </div>
            </dl>
          </SectionCard>
          <SectionCard title="Price list">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-2 pr-3">Description</th>
                  <th className="py-2 pr-3">Unit</th>
                  <th className="py-2 text-right">Agreed unit price</th>
                </tr>
              </thead>
              <tbody>
                {fa.items.map((it) => (
                  <tr key={it.id} className="border-t border-gray-100">
                    <td className="py-2 pr-3">{it.description}</td>
                    <td className="py-2 pr-3">{it.uom || "-"}</td>
                    <td className="py-2 text-right tabular-nums">{money(it.unit_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </SectionCard>
        </div>
        <div className="space-y-5">
          <SectionCard title="Workflow">
            <Timeline
              steps={[
                { label: "Drafted by Procurement", by: fa.requested_by_name, done: true },
                { label: "Submitted to the Managing Director", done: fa.status !== "DRAFT" && fa.status !== "REJECTED", current: fa.status === "DRAFT" || fa.status === "REJECTED" },
                {
                  label: fa.status === "TERMINATED" ? "Approved, later terminated" : "Approved by the Managing Director",
                  by: fa.approved_by_name,
                  on: fa.approved_at,
                  done: !!fa.approved_at,
                  current: fa.status === "SUBMITTED",
                  detail: fa.decision_comment && fa.status !== "REJECTED" ? <p className="mt-1 text-xs italic text-gray-600">{fa.decision_comment}</p> : null,
                },
              ]}
            />
          </SectionCard>
          <SectionCard title="Actions">
            <div className="flex flex-col gap-3">
              <ReasonButton disabledReason={submitReason} onClick={() => run("submit")}>
                Submit to the MD
              </ReasonButton>
              <ReasonButton disabledReason={decideReason} onClick={() => setDecision("approve")}>
                Approve
              </ReasonButton>
              <ReasonButton variant="outline" disabledReason={decideReason} onClick={() => setDecision("reject")}>
                Reject
              </ReasonButton>
              <ReasonButton variant="outline" disabledReason={terminateReason} onClick={() => setDecision("terminate")}>
                Terminate
              </ReasonButton>
            </div>
          </SectionCard>
        </div>
      </div>

      <NoteDialog
        open={decision !== null}
        onOpenChange={(v) => !v && setDecision(null)}
        title={decision === "approve" ? "Approve the agreement" : decision === "reject" ? "Reject the agreement" : "Terminate the agreement"}
        description={
          decision === "terminate" ? "No further purchase orders can be raised under it." : decision === "reject" ? "It goes back to Procurement to correct and resubmit." : undefined
        }
        label="Comment"
        required={decision === "reject"}
        confirmLabel={decision === "approve" ? "Approve" : decision === "reject" ? "Reject" : "Terminate"}
        busy={act.isPending}
        onConfirm={async (comment) => {
          const a = decision as string;
          setDecision(null);
          await run(a, { comment });
        }}
      />
    </div>
  );
}
