"use client";

/** The coupon register: every serial received, its status, the fuel request it was issued to; cancel or
 * mark a coupon lost with a note. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf } from "@/lib/apiResource";
import {
  ListTable,
  NoteDialog,
  OkNote,
  PageHeader,
  ServerProblems,
  StatusPill,
  fmtDateTime,
  inputClass,
  td,
} from "@/components/workflow/RecordUi";
import {
  COUPON_STATUS,
  COUPON_TONES,
  FuelCoupon,
  couponBatches,
  coupons,
  useCouponPage,
} from "@/features/admin/controllers/fuelControlController";
import FuelNav from "./FuelNav";

const SIZE = 50;

export default function CouponRegister() {
  const params = useSearchParams();
  const [status, setStatus] = useState(params?.get("status") || "");
  const [batch, setBatch] = useState(params?.get("batch") || "");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading, error, refetch } = useCouponPage({ status, batch, search: q, page, size: SIZE });
  const { data: batches = [] } = couponBatches.useList({ status: "RECEIVED" });
  const act = coupons.useAction();
  const [target, setTarget] = useState<{ coupon: FuelCoupon; action: "cancel" | "lost" } | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);

  // search as you type, without a request per key
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const rows = data?.results || [];
  const total = data?.pagination?.count ?? rows.length;
  const pages = data?.pagination?.total_pages ?? 1;

  const markReason = (c: FuelCoupon) =>
    c.status === "IN_STOCK" || c.status === "ISSUED" ? (act.isPending ? "Working..." : null) : `The coupon is ${COUPON_STATUS[c.status].toLowerCase()}.`;

  const onMark = async (note: string) => {
    if (!target) return;
    setProblems([]);
    setDone(null);
    try {
      const res = await act.mutateAsync({ id: target.coupon.id, action: target.action, payload: { note } });
      toast.success(res.message || "Done.");
      setDone(
        `${res.message || "Done."}${target.coupon.status === "ISSUED" && target.coupon.request_number ? ` Fuel request ${target.coupon.request_number} is back to approved: issue it another coupon.` : ""}`
      );
      refetch();
    } catch (e) {
      setProblems(problemsOf(e));
    } finally {
      setTarget(null);
    }
  };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FuelNav />
      <PageHeader
        title="Coupon register"
        subtitle="One line per coupon received. A coupon is issued to one fuel request and pays for one fill-up. Cancel a spoilt coupon or mark one lost, with a note."
        actions={
          <Link href={AdminRoutes.FUEL_COUPON_BATCHES}>
            <Button variant="outline">Coupon replenishments</Button>
          </Link>
        }
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
      {done && <OkNote>{done}</OkNote>}
      <div className="flex flex-wrap gap-3">
        <input className={`${inputClass} !w-60`} placeholder="Search serial number" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search serial" />
        <select className={`${inputClass} !w-48`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
          <option value="">All statuses</option>
          {Object.entries(COUPON_STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select className={`${inputClass} !w-80`} value={batch} onChange={(e) => { setBatch(e.target.value); setPage(1); }} aria-label="Booklet">
          <option value="">All booklets</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.batch_number}: {b.vendor_name}, {b.location_name}
            </option>
          ))}
        </select>
      </div>
      {!isLoading && !error && rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">
          {status || batch || q ? (
            "No coupon matches these filters."
          ) : (
            <>
              The register is empty. Coupons are added when an approved{" "}
              <Link className="text-blue-700 underline" href={AdminRoutes.FUEL_COUPON_BATCHES}>
                replenishment
              </Link>{" "}
              is received.
            </>
          )}
        </div>
      ) : (
        <>
          <ListTable head={["Serial no.", "Booklet", "Filling station", "Status", "Issued to", "Vehicle", "Issued", "Note", ""]} isLoading={isLoading} error={error}>
            {rows.map((c) => {
              const why = markReason(c);
              return (
                <tr key={c.id} className="border-t border-gray-100">
                  <td className={`${td} whitespace-nowrap font-medium text-gray-900`}>{c.serial_number}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    <Link className="text-blue-700 hover:underline" href={AdminRoutes.FUEL_COUPON_BATCH_DETAIL.replace(":id", c.batch)}>
                      {c.batch_number}
                    </Link>
                  </td>
                  <td className={td}>{c.vendor_name || "-"}</td>
                  <td className={td}>
                    <StatusPill status={c.status} label={COUPON_STATUS[c.status]} tones={COUPON_TONES} />
                  </td>
                  <td className={`${td} whitespace-nowrap`}>
                    {c.issued_to ? (
                      <Link className="text-blue-700 hover:underline" href={AdminRoutes.FUEL_REQUEST_DETAIL.replace(":id", c.issued_to)}>
                        {c.request_number}
                      </Link>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className={td}>{c.vehicle || "-"}</td>
                  <td className={`${td} whitespace-nowrap`}>{c.issued_at ? fmtDateTime(c.issued_at) : "-"}</td>
                  <td className={`${td} max-w-xs`}>{c.note || "-"}</td>
                  <td className={`${td} whitespace-nowrap text-right`}>
                    {why ? (
                      <span className="text-xs text-gray-400" title={why}>
                        {c.status === "USED" ? "Used for a fill-up" : why}
                      </span>
                    ) : (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => setTarget({ coupon: c, action: "cancel" })}>
                          Cancel
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setTarget({ coupon: c, action: "lost" })}>
                          Mark lost
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </ListTable>
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              {total.toLocaleString()} coupon{total === 1 ? "" : "s"}
              {pages > 1 ? `, page ${page} of ${pages}` : ""}
            </span>
            {pages > 1 && (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            )}
          </div>
        </>
      )}
      <NoteDialog
        open={!!target}
        onOpenChange={(o) => !o && setTarget(null)}
        title={target ? `${target.action === "cancel" ? "Cancel" : "Mark lost"}: coupon ${target.coupon.serial_number}` : ""}
        description={
          target?.coupon.status === "ISSUED"
            ? `It was issued to ${target.coupon.request_number}. That request goes back to approved so another coupon can be issued.`
            : "The coupon can no longer be issued."
        }
        label={target?.action === "cancel" ? "Why it is cancelled" : "What happened to it"}
        required
        confirmLabel={target?.action === "cancel" ? "Cancel the coupon" : "Mark lost"}
        busy={act.isPending}
        onConfirm={onMark}
      />
    </div>
  );
}
