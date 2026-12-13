"use client";

/** A coupon replenishment: submit, Director of Finance approves / rejects, admin receives the coupons. */
import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf, useMe } from "@/lib/apiResource";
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
  fmtDateTime,
  money,
} from "@/components/workflow/RecordUi";
import {
  BATCH_STATUS,
  BATCH_TONES,
  COUPON_STATUS,
  COUPON_TONES,
  couponBatches,
  serialOf,
  useCouponPage,
} from "@/features/admin/controllers/fuelControlController";
import FuelNav from "./FuelNav";

export default function CouponBatchDetail() {
  const { id } = useParams() as { id: string };
  const { data: b, isLoading, error } = couponBatches.useOne(id);
  const act = couponBatches.useAction();
  const me = useMe();
  const [problems, setProblems] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"approve" | "reject" | null>(null);
  const { data: page, refetch: refetchCoupons } = useCouponPage({ batch: id, size: 1000 });
  const list = page?.results || [];

  const run = async (action: string, payload?: Record<string, any>) => {
    setProblems([]);
    setDone(null);
    try {
      const res = await act.mutateAsync({ id, action, payload });
      toast.success(res.message || "Done.");
      setDone(res.message || null);
      if (action === "receive") refetchCoupons();
    } catch (e) {
      setProblems(problemsOf(e));
    } finally {
      setDialog(null);
    }
  };

  if (isLoading) return <p className="p-6 text-sm text-gray-500">Loading...</p>;
  if (error || !b) return <p className="p-6 text-sm text-red-700">{(error as Error)?.message || "This replenishment could not be loaded."}</p>;

  const busy = act.isPending ? "Working..." : null;
  const mine = !!me.id && me.id === b.created_by;
  const acts: string[] = (b as any).my_actions || [];
  const editable = b.status === "DRAFT" || b.status === "REJECTED";
  const submitReason = !editable ? `It is ${BATCH_STATUS[b.status].toLowerCase()}.` : busy;
  const decideReason =
    b.status !== "SUBMITTED"
      ? b.status === "DRAFT" || b.status === "REJECTED"
        ? "Submit it to the Director of Finance first."
        : "Already decided."
      : busy;
  const approveReason = decideReason || (mine ? "You raised this replenishment, so someone else must approve it." : null);
  const receiveReason =
    b.status === "RECEIVED"
      ? "Already received into the register."
      : b.status !== "APPROVED"
      ? "Coupons are received after the Director of Finance approves the replenishment."
      : busy;
  const counts = list.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.status]: (acc[c.status] || 0) + 1 }), {});

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FuelNav />
      <PageHeader
        backHref={AdminRoutes.FUEL_COUPON_BATCHES}
        backLabel="All replenishments"
        title={`Coupon replenishment ${b.batch_number}`}
        status={<StatusPill status={b.status} label={BATCH_STATUS[b.status]} tones={BATCH_TONES} />}
        subtitle={`${b.count} coupons from ${b.vendor_name} for ${b.location_name}`}
        actions={
          editable && acts.includes("edit") ? (
            <Link href={`${AdminRoutes.FUEL_COUPON_BATCH_CREATE}?id=${b.id}`}>
              <Button variant="outline">Edit</Button>
            </Link>
          ) : null
        }
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
      {done && <OkNote>{done}</OkNote>}

      <div className="grid gap-5 lg:grid-cols-3">
        <SectionCard title="Booklet" className="lg:col-span-2">
          <dl className="grid gap-4 text-sm md:grid-cols-2">
            <KV k="Filling station" v={b.vendor_name} />
            <KV k="Office" v={b.location_name} />
            <KV k="Serials" v={`${serialOf(b.serial_prefix, b.serial_from, b.serial_to)} to ${serialOf(b.serial_prefix, b.serial_to, b.serial_to)}`} />
            <KV k="Number of coupons" v={b.count} />
            <KV k="Value per coupon" v={b.coupon_value ? money(b.coupon_value, "NGN ") : "Not stated"} />
            <KV k="Total value" v={b.coupon_value ? money(Number(b.coupon_value) * b.count, "NGN ") : "-"} />
            <div className="md:col-span-2">
              <KV k="Reason" v={b.reason} />
            </div>
            {b.decision_comment && (
              <div className="md:col-span-2">
                <KV k={b.status === "REJECTED" ? "Reason for rejection" : "Director of Finance's comment"} v={b.decision_comment} />
              </div>
            )}
          </dl>
        </SectionCard>
        <div className="space-y-5">
          <SectionCard title="Workflow">
            <Timeline
              steps={[
                { label: "Raised", by: b.created_by_name, done: true },
                { label: "Submitted to the Director of Finance", done: b.status !== "DRAFT", current: b.status === "DRAFT" || b.status === "REJECTED" },
                b.status === "REJECTED"
                  ? { label: "Rejected", done: true }
                  : { label: "Approved by the Director of Finance", by: b.approved_by_name, on: b.approved_at, done: b.status === "APPROVED" || b.status === "RECEIVED", current: b.status === "SUBMITTED" },
                { label: "Received into the register", on: b.received_at, done: b.status === "RECEIVED", current: b.status === "APPROVED" },
              ]}
            />
          </SectionCard>
          <SectionCard title="Actions">
            <div className="flex flex-col gap-3">
              {/* only the steps this user may take (the server lists them in my_actions) */}
              {acts.includes("submit") && (
                <ReasonButton disabledReason={submitReason} onClick={() => run("submit")}>
                  {b.status === "REJECTED" ? "Resubmit to the Director of Finance" : "Submit to the Director of Finance"}
                </ReasonButton>
              )}
              {acts.includes("approve") && (
                <ReasonButton disabledReason={approveReason} onClick={() => setDialog("approve")}>
                  Approve (Director of Finance)
                </ReasonButton>
              )}
              {acts.includes("reject") && (
                <ReasonButton variant="outline" disabledReason={decideReason} onClick={() => setDialog("reject")}>
                  Reject
                </ReasonButton>
              )}
              {acts.includes("receive") && (
                <ReasonButton disabledReason={receiveReason} onClick={() => run("receive")}>
                  Receive the coupons into the register
                </ReasonButton>
              )}
              {!acts.length && <p className="text-sm text-gray-600">Nothing for you to do on this replenishment now.</p>}
            </div>
            <p className="mt-3 text-xs text-gray-500">Only the Director of Finance approves or rejects; the server refuses anyone else.</p>
          </SectionCard>
        </div>
      </div>

      <SectionCard
        title="Coupons in this booklet"
        subtitle={
          b.status === "RECEIVED"
            ? Object.entries(counts)
                .map(([k, n]) => `${n} ${COUPON_STATUS[k]?.toLowerCase() || k}`)
                .join(", ")
            : undefined
        }
        actions={
          b.status === "RECEIVED" ? (
            <Link className="text-sm text-blue-700 hover:underline" href={`${AdminRoutes.FUEL_COUPONS}?batch=${b.id}`}>
              Open in the coupon register
            </Link>
          ) : null
        }
      >
        {b.status !== "RECEIVED" ? (
          <p className="text-sm text-gray-500">The coupons appear here once the booklet is received into the register.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {list.map((c) => (
              <span key={c.id} title={c.request_number ? `${c.request_number}${c.vehicle ? `, ${c.vehicle}` : ""}` : c.note || undefined}>
                <StatusPill status={c.status} label={`${c.serial_number}: ${COUPON_STATUS[c.status]}`} tones={COUPON_TONES} />
              </span>
            ))}
          </div>
        )}
      </SectionCard>
      {b.received_at && <p className="text-xs text-gray-500">Received {fmtDateTime(b.received_at)}.</p>}
      <NoteDialog
        open={dialog === "approve"}
        onOpenChange={(o) => setDialog(o ? "approve" : null)}
        title={`Approve ${b.batch_number}`}
        description={`${b.count} coupons from ${b.vendor_name} for ${b.location_name}. Admin then receives them into the register.`}
        label="Comment (optional)"
        confirmLabel="Approve"
        busy={act.isPending}
        onConfirm={(comment) => run("approve", { comment })}
      />
      <NoteDialog
        open={dialog === "reject"}
        onOpenChange={(o) => setDialog(o ? "reject" : null)}
        title={`Reject ${b.batch_number}`}
        description="Say why, so it can be corrected and resubmitted."
        label="Reason"
        required
        confirmLabel="Reject"
        busy={act.isPending}
        onConfirm={(comment) => run("reject", { comment })}
      />
    </div>
  );
}
