"use client";

/** A fuel request: approve / reject (not by the requester or the driver), issue a coupon from stock,
 * record the fill-up against it, cancel. */
import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf, useMe } from "@/lib/apiResource";
import { useFuelMe } from "@/features/admin/components/fleet-management/fuel-control/FuelNav";
import {
  Field,
  InfoNote,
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
  inputClass,
  money,
  qty,
} from "@/components/workflow/RecordUi";
import { useLocationOptions } from "@/features/admin/controllers/storesPolicyController";
import {
  FILL_UP_STATUS,
  FILL_UP_TONES,
  REQUEST_STATUS,
  REQUEST_TONES,
  couponBatches,
  coupons,
  fuelRequests,
  litres,
  useDriverOptions,
  useTripOptions,
  useVehicleOptions,
} from "@/features/admin/controllers/fuelControlController";

export default function FuelRequestDetail() {
  const { id } = useParams() as { id: string };
  const { data: r, isLoading, error } = fuelRequests.useOne(id);
  const act = fuelRequests.useAction();
  const me = useMe();
  // approval and coupon issue are the admin / transport officer's (the server says who)
  const officer = useFuelMe().is_fleet_officer;
  const { data: drivers } = useDriverOptions();
  const { data: vehicles } = useVehicleOptions();
  const { data: locations } = useLocationOptions();
  const { data: trips } = useTripOptions();
  const [problems, setProblems] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"approve" | "reject" | "cancel" | "issue" | null>(null);

  const run = async (action: string, payload?: Record<string, any>) => {
    setProblems([]);
    setDone(null);
    try {
      const res = await act.mutateAsync({ id, action, payload });
      toast.success(res.message || "Done.");
      setDone(res.message || null);
    } catch (e) {
      setProblems(problemsOf(e));
    } finally {
      setDialog(null);
    }
  };

  if (isLoading) return <p className="p-6 text-sm text-gray-500">Loading...</p>;
  if (error || !r) return <p className="p-6 text-sm text-red-700">{(error as Error)?.message || "This fuel request could not be loaded."}</p>;

  const driverUser = drivers.find((d) => d.id === r.driver)?.user_id;
  const isRequester = !!me.id && me.id === r.created_by;
  const isDriver = !!me.id && !!driverUser && me.id === driverUser;
  const busy = act.isPending ? "Working..." : null;
  const vehicle = vehicles.find((x) => x.id === r.vehicle);
  const trip = trips.find((t) => t.id === r.vehicle_request);
  const office = locations.find((l) => l.id === r.location)?.name;

  const decideReason =
    !officer
      ? "The admin / transport officer approves fuel requests."
      : r.status !== "PENDING"
      ? `Only a pending request is approved or rejected (this one is ${REQUEST_STATUS[r.status]?.toLowerCase()}).`
      : isRequester
      ? "You raised this request, so someone else must approve it."
      : isDriver
      ? "You are the driver on this request, so someone else must approve it."
      : busy;
  const issueReason =
    !officer
      ? "The admin / transport officer issues coupons."
      : r.status === "PENDING"
      ? "A coupon is issued after the request is approved."
      : r.status !== "APPROVED"
      ? r.status === "COUPON_ISSUED" || r.status === "FUELLED"
        ? `Coupon ${r.coupon?.serial_number || ""} has been issued.`
        : `The request is ${REQUEST_STATUS[r.status]?.toLowerCase()}.`
      : busy;
  const fillReason =
    r.status === "FUELLED"
      ? "The fill-up has been recorded."
      : r.status !== "COUPON_ISSUED"
      ? "The fill-up is recorded after a coupon is issued."
      : null;
  const cancelReason =
    r.status === "FUELLED" || r.status === "CANCELLED" || r.status === "REJECTED"
      ? `The request is ${REQUEST_STATUS[r.status]?.toLowerCase()}.`
      : busy;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={AdminRoutes.FUEL_REQUESTS}
        backLabel="All fuel requests"
        title={`Fuel request ${r.request_number}`}
        status={<StatusPill status={r.status} label={REQUEST_STATUS[r.status]} tones={REQUEST_TONES} />}
        subtitle={`${r.vehicle_name}, ${litres(r.litres_requested)}, raised by ${r.created_by_name || "-"} on ${fmtDateTime(r.created_datetime)}`}
        actions={
          <Link href={AdminRoutes.FUEL_REQUEST_SLIP.replace(":id", r.id)}>
            <Button variant="outline">{r.coupon ? "Coupon issue slip" : "Fuel request form"}</Button>
          </Link>
        }
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
      {done && <OkNote>{done}</OkNote>}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <SectionCard title="Request">
            <dl className="grid gap-4 text-sm md:grid-cols-2">
              <KV k="Vehicle" v={r.vehicle_name} />
              <KV k="Tank capacity" v={vehicle?.tank ? `${qty(vehicle.tank)} litres` : "Not recorded"} />
              <KV k="Driver" v={r.driver_name} />
              <KV k="Approved trip" v={trip?.label || (r.vehicle_request ? "Linked trip" : "None")} />
              <div className="md:col-span-2">
                <KV k="Purpose" v={r.purpose} />
              </div>
              <KV k="Project" v={r.project_name || "Not charged to a project"} />
              <KV k="Office" v={office} />
              <KV k="Filling station" v={r.vendor_name || "Any station"} />
              <KV k="Litres requested" v={litres(r.litres_requested)} />
              <KV k="Odometer at request" v={r.odometer_now !== null && r.odometer_now !== undefined ? `${qty(r.odometer_now)} km` : "-"} />
              <KV k="Coupon" v={r.coupon ? `${r.coupon.serial_number} (${r.coupon.status.toLowerCase().replace("_", " ")})` : "Not issued"} />
              {r.decision_comment && (
                <div className="md:col-span-2">
                  <KV k={r.status === "REJECTED" ? "Reason for rejection" : "Approver's comment"} v={r.decision_comment} />
                </div>
              )}
            </dl>
          </SectionCard>

          <SectionCard
            title="Fill-up"
            actions={
              r.fill_up ? (
                <Link className="text-sm text-blue-700 hover:underline" href={AdminRoutes.VIEW_FUEL_CONSUMPTION.replace(":id", r.fill_up.id)}>
                  Open the fill-up
                </Link>
              ) : null
            }
          >
            {r.fill_up ? (
              <div className="space-y-3 text-sm">
                <dl className="grid gap-4 md:grid-cols-3">
                  <KV k="Litres pumped" v={litres(r.fill_up.quantity)} />
                  <KV k="Amount" v={money(r.fill_up.amount, "NGN ")} />
                  <KV k="Status" v={<StatusPill status={r.fill_up.status} label={FILL_UP_STATUS[r.fill_up.status]} tones={FILL_UP_TONES} />} />
                </dl>
                <FlagList flags={r.fill_up.flags} />
              </div>
            ) : (
              <p className="text-sm text-gray-500">No fill-up recorded yet.</p>
            )}
          </SectionCard>
        </div>

        <div className="space-y-5">
          <SectionCard title="Workflow">
            <Timeline
              steps={[
                { label: "Requested", by: r.created_by_name, on: r.created_datetime, done: true },
                r.status === "REJECTED"
                  ? { label: "Rejected", by: r.approved_by_name, done: true }
                  : {
                      label: "Approved",
                      by: r.approved_by_name,
                      on: r.approved_at,
                      done: !!r.approved_at && r.status !== "PENDING",
                      current: r.status === "PENDING",
                    },
                {
                  label: r.coupon ? `Coupon ${r.coupon.serial_number} issued` : "Coupon issued",
                  done: ["COUPON_ISSUED", "FUELLED"].includes(r.status),
                  current: r.status === "APPROVED",
                },
                { label: "Fuelled (fill-up recorded)", done: r.status === "FUELLED", current: r.status === "COUPON_ISSUED" },
              ]}
            />
            {r.status === "CANCELLED" && <p className="mt-3 text-sm text-gray-600">This request was cancelled; any unused coupon went back into stock.</p>}
          </SectionCard>
          <SectionCard title="Actions">
            <div className="flex flex-col gap-3">
              <ReasonButton disabledReason={decideReason} onClick={() => setDialog("approve")}>
                Approve
              </ReasonButton>
              <ReasonButton variant="outline" disabledReason={decideReason} onClick={() => setDialog("reject")}>
                Reject
              </ReasonButton>
              <ReasonButton disabledReason={issueReason} onClick={() => setDialog("issue")}>
                Issue a coupon
              </ReasonButton>
              {fillReason ? (
                <ReasonButton variant="outline" disabledReason={fillReason}>
                  Record the fill-up
                </ReasonButton>
              ) : (
                <Link href={`${AdminRoutes.CREATE_FUEL_CONSUMPTION}?request=${r.id}`}>
                  <Button>Record the fill-up</Button>
                </Link>
              )}
              <ReasonButton variant="outline" disabledReason={cancelReason} onClick={() => setDialog("cancel")}>
                Cancel the request
              </ReasonButton>
            </div>
            <p className="mt-3 text-xs text-gray-500">
              Approval and coupon issue are for the admin / transport officer or management; the server refuses anyone else.
            </p>
          </SectionCard>
        </div>
      </div>

      <NoteDialog
        open={dialog === "approve"}
        onOpenChange={(o) => setDialog(o ? "approve" : null)}
        title={`Approve ${r.request_number}`}
        description={`${litres(r.litres_requested)} for ${r.vehicle_name}. A coupon is issued next.`}
        label="Comment (optional)"
        confirmLabel="Approve"
        busy={act.isPending}
        onConfirm={(comment) => run("approve", { comment })}
      />
      <NoteDialog
        open={dialog === "reject"}
        onOpenChange={(o) => setDialog(o ? "reject" : null)}
        title={`Reject ${r.request_number}`}
        description="The requester sees the reason."
        label="Reason for rejection"
        required
        confirmLabel="Reject"
        busy={act.isPending}
        onConfirm={(comment) => run("reject", { comment })}
      />
      <CancelDialog open={dialog === "cancel"} onOpenChange={(o) => setDialog(o ? "cancel" : null)} busy={act.isPending} onConfirm={() => run("cancel")} number={r.request_number} />
      {dialog === "issue" && (
        <IssueCouponDialog
          location={r.location}
          vendor={r.vendor}
          vendorName={r.vendor_name}
          office={office}
          busy={act.isPending}
          onClose={() => setDialog(null)}
          onConfirm={(coupon) => run("issue-coupon", coupon ? { coupon } : {})}
        />
      )}
    </div>
  );
}

export function FlagList({ flags, empty = "No flags: the fill-up passed the checks." }: { flags?: string[] | null; empty?: string }) {
  if (!flags || flags.length === 0) return <p className="text-sm text-green-700">{empty}</p>;
  return (
    <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      <p className="font-medium">Needs a look ({flags.length}):</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        {flags.map((f, i) => (
          <li key={i}>{f}</li>
        ))}
      </ul>
    </div>
  );
}

function CancelDialog({ open, onOpenChange, busy, onConfirm, number }: { open: boolean; onOpenChange: (v: boolean) => void; busy: boolean; onConfirm: () => void; number: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel {number}</DialogTitle>
          <DialogDescription>The request is closed. A coupon issued but not used goes back into stock.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep the request
          </Button>
          <ReasonButton variant="destructive" disabledReason={busy ? "Working..." : null} onClick={onConfirm}>
            Cancel the request
          </ReasonButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Pick the coupon to issue: the next serial in stock for the office (and station), or a named one. */
function IssueCouponDialog({
  location,
  vendor,
  vendorName,
  office,
  busy,
  onClose,
  onConfirm,
}: {
  location: string;
  vendor?: string | null;
  vendorName?: string | null;
  office?: string;
  busy: boolean;
  onClose: () => void;
  onConfirm: (coupon: string | null) => void;
}) {
  const { data: batches = [] } = couponBatches.useList({ status: "RECEIVED", location, ...(vendor ? { vendor } : {}) });
  const { data: stock = [], isLoading } = coupons.useList({ status: "IN_STOCK" });
  const [choice, setChoice] = useState("");
  const batchIds = useMemo(() => new Set(batches.map((b) => b.id)), [batches]);
  const usable = useMemo(() => stock.filter((c) => batchIds.has(c.batch)).sort((a, b) => a.serial_number.localeCompare(b.serial_number)), [stock, batchIds]);
  const where = `${office || "this office"}${vendor ? ` and ${vendorName || "the station"}` : ""}`;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Issue a coupon</DialogTitle>
          <DialogDescription>Coupons come from the stock received for {where}.</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <p className="text-sm text-gray-500">Loading the coupons in stock...</p>
        ) : usable.length === 0 ? (
          <InfoNote>
            No coupon in stock was found for {where}. Raise a coupon replenishment and receive it into the register first; issuing now asks the
            server for the next serial and shows its answer.
          </InfoNote>
        ) : (
          <Field label="Coupon" help={`${usable.length} in stock. Leave on the next serial unless you are handing over a different booklet leaf.`}>
            <select className={inputClass} value={choice} onChange={(e) => setChoice(e.target.value)}>
              <option value="">Next in stock ({usable[0].serial_number})</option>
              {usable.slice(0, 300).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.serial_number} ({c.batch_number}{c.vendor_name ? `, ${c.vendor_name}` : ""})
                </option>
              ))}
            </select>
          </Field>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <ReasonButton disabledReason={busy ? "Working..." : null} onClick={() => onConfirm(choice || null)}>
            Issue coupon
          </ReasonButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
