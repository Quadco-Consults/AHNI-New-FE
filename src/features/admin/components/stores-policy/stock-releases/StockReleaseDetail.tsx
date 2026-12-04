"use client";

/** One Stock Release Form: details, items, workflow, approve and release. */
import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf, useMe } from "@/lib/apiResource";
import {
  Field,
  KV,
  PageHeader,
  ReasonButton,
  SectionCard,
  ServerProblems,
  StatusPill,
  Timeline,
  inputClass,
  qty,
} from "@/components/workflow/RecordUi";
import {
  RECIPIENT_TYPES,
  RELEASE_TONES,
  labelOf,
  stockReleases,
  useLocationOptions,
  usePartnerOptions,
  useProjectOptions,
} from "@/features/admin/controllers/storesPolicyController";

export function useReleaseNames(r?: { partner?: string | null; project?: string | null; recipient_location?: string | null } | null) {
  const { data: partners } = usePartnerOptions();
  const { data: projects } = useProjectOptions();
  const { data: locations } = useLocationOptions();
  return {
    partner: partners.find((p) => p.id === r?.partner)?.name,
    project: projects.find((p) => p.id === r?.project)?.name,
    location: locations.find((l) => l.id === r?.recipient_location)?.name,
  };
}

export default function StockReleaseDetail() {
  const { id } = useParams() as { id: string };
  const { data: r, isLoading, error } = stockReleases.useOne(id);
  const act = stockReleases.useAction();
  const me = useMe();
  const names = useReleaseNames(r);
  const [problems, setProblems] = useState<string[]>([]);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [waybill, setWaybill] = useState("");

  const run = async (action: string, payload?: Record<string, any>) => {
    setProblems([]);
    try {
      const res = await act.mutateAsync({ id, action, payload });
      toast.success(res.message || "Done.");
      return true;
    } catch (e) {
      setProblems(problemsOf(e));
      return false;
    }
  };

  if (isLoading) return <p className="p-6 text-sm text-gray-500">Loading...</p>;
  if (error || !r) return <p className="p-6 text-sm text-red-700">{(error as Error)?.message || "This stock release could not be loaded."}</p>;

  const busy = act.isPending ? "Working..." : null;
  const approveReason =
    r.status !== "DRAFT" ? "Only a draft release is approved." : me.is(r.created_by_name) ? "You raised this release, so someone else must approve it." : busy;
  const releaseReason = r.status !== "APPROVED" ? (r.status === "RELEASED" ? "Already released." : "The store releases the items after approval.") : busy;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={AdminRoutes.STOCK_RELEASES}
        backLabel="All stock releases"
        title={`Stock release ${r.release_number}`}
        status={<StatusPill status={r.status} tones={RELEASE_TONES} />}
        subtitle={`${r.store_name} to ${r.recipient_name}`}
        actions={
          <>
            {r.status === "DRAFT" && (
              <Link href={`${AdminRoutes.STOCK_RELEASE_CREATE}?id=${r.id}`}>
                <Button variant="outline">Edit</Button>
              </Link>
            )}
            <Link href={AdminRoutes.STOCK_RELEASE_DOCUMENT.replace(":id", r.id)}>
              <Button variant="outline">Stock Release Form</Button>
            </Link>
          </>
        }
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <SectionCard title="Details">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <KV k="From store" v={r.store_name} />
              <KV k="Recipient type" v={labelOf(RECIPIENT_TYPES, r.recipient_type)} />
              <KV k="Recipient" v={r.recipient_name} />
              {r.recipient_type === "PARTNER" ? <KV k="Partner" v={names.partner} /> : <KV k="Location" v={names.location} />}
              <KV k="Receiving officer" v={r.receiving_officer} />
              <KV k="Project" v={names.project} />
              <KV k="Waybill number" v={r.waybill_number} />
              <div className="sm:col-span-2">
                <KV k="Purpose" v={r.purpose} />
              </div>
            </dl>
          </SectionCard>
          <SectionCard title="Items">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3 text-right">Quantity</th>
                  <th className="py-2">Remark</th>
                </tr>
              </thead>
              <tbody>
                {r.items.map((it) => (
                  <tr key={it.id} className="border-t border-gray-100">
                    <td className="py-2 pr-3">{it.item_name}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{qty(it.quantity)}</td>
                    <td className="py-2">{it.remark || "-"}</td>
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
                { label: "Requested", by: r.created_by_name, on: r.created_datetime, done: true },
                { label: "Approved", by: r.approved_by_name, on: r.approved_at, done: !!r.approved_at, current: r.status === "DRAFT" },
                { label: "Released by the store", by: r.released_by_name, on: r.released_at, done: r.status === "RELEASED", current: r.status === "APPROVED" },
                { label: "Received by the recipient (signed on the form)", done: false },
              ]}
            />
          </SectionCard>
          <SectionCard title="Actions">
            <div className="flex flex-col gap-3">
              <ReasonButton disabledReason={approveReason} onClick={() => run("approve")}>
                Approve release
              </ReasonButton>
              <ReasonButton
                variant="outline"
                disabledReason={releaseReason}
                onClick={() => {
                  setWaybill(r.waybill_number || "");
                  setReleaseOpen(true);
                }}
              >
                Release items
              </ReasonButton>
            </div>
          </SectionCard>
        </div>
      </div>

      <Dialog open={releaseOpen} onOpenChange={setReleaseOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Release the items</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-600">The quantities are issued from {r.store_name}. Print the Stock Release Form for the recipient to sign.</p>
          <Field label="Waybill number">
            <input className={inputClass} value={waybill} onChange={(e) => setWaybill(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReleaseOpen(false)}>
              Cancel
            </Button>
            <ReasonButton disabledReason={busy} onClick={async () => (await run("release", waybill.trim() ? { waybill_number: waybill.trim() } : {})) && setReleaseOpen(false)}>
              Release
            </ReasonButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
