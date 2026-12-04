"use client";

/** Raise (or edit, while draft) a Return / Repair to Vendor from a goods received note. */
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf } from "@/lib/apiResource";
import {
  Field,
  InfoNote,
  PageHeader,
  ReasonButton,
  SectionCard,
  ServerProblems,
  inputClass,
  money,
  qty,
} from "@/components/workflow/RecordUi";
import {
  RETURN_REASONS,
  RETURN_REMEDIES,
  goodsReturns,
  useGrn,
  useGrnOptions,
} from "@/features/admin/controllers/storesPolicyController";

type Line = { quantity: string; unit_value: string };

export default function GoodsReturnForm() {
  const router = useRouter();
  const search = useSearchParams();
  const editId = search?.get("id") || "";
  const { data: existing } = goodsReturns.useOne(editId, !!editId);
  const [grn, setGrn] = useState(search?.get("grn") || "");
  const [rga, setRga] = useState("");
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [remedy, setRemedy] = useState("REPLACEMENT");
  const [vendorPays, setVendorPays] = useState(true);
  const [lines, setLines] = useState<Record<string, Line>>({});
  const [problems, setProblems] = useState<string[]>([]);

  const { data: grns, isLoading: grnsLoading } = useGrnOptions();
  const { grn: grnData, isLoading: grnLoading } = useGrn(grn);
  const { data: priorReturns = [] } = goodsReturns.useList({ grn }, !!grn);
  const save = goodsReturns.useSave();

  useEffect(() => {
    if (!existing) return;
    setGrn(existing.grn);
    setRga(existing.rga_number);
    setReason(existing.reason);
    setDetails(existing.reason_details);
    setRemedy(existing.remedy);
    setVendorPays(existing.shipping_paid_by_vendor);
    setLines(
      Object.fromEntries(existing.items.map((it) => [String(it.grn_item), { quantity: String(Number(it.quantity)), unit_value: String(Number(it.unit_value || 0)) }]))
    );
  }, [existing]);

  // already returned on other (not cancelled) returns, per GRN line
  const alreadyReturned = useMemo(() => {
    const m: Record<string, number> = {};
    priorReturns
      .filter((r) => r.status !== "CANCELLED" && r.id !== editId)
      .forEach((r) => r.items.forEach((it) => (m[String(it.grn_item)] = (m[String(it.grn_item)] || 0) + Number(it.quantity || 0))));
    return m;
  }, [priorReturns, editId]);

  const orderError = reason === "ORDER_ERROR";
  const chosen = (grnData?.items || [])
    .map((it) => ({ it, line: lines[String(it.id)] }))
    .filter(({ line }) => line && Number(line.quantity) > 0);
  const total = chosen.reduce((s, { it, line }) => s + Number(line.quantity) * Number(line.unit_value || it.unit_price || 0), 0);

  const lineProblem = (grnData?.items || [])
    .map((it) => {
      const q = Number(lines[String(it.id)]?.quantity || 0);
      const max = it.received - (alreadyReturned[String(it.id)] || 0);
      return q > max ? `${it.name}: at most ${qty(max)} can be returned (${qty(it.received)} received, ${qty(alreadyReturned[String(it.id)] || 0)} already returned).` : null;
    })
    .filter(Boolean) as string[];

  const disabledReason = !grn
    ? "Choose the goods received note first."
    : !reason
    ? "Choose the reason for the return."
    : chosen.length === 0
    ? "Enter the quantity to return for at least one item."
    : lineProblem.length
    ? "Some quantities are more than can be returned."
    : save.isPending
    ? "Saving..."
    : null;

  const submit = async () => {
    setProblems([]);
    try {
      const rec = await save.mutateAsync({
        id: editId || null,
        payload: {
          grn,
          rga_number: rga.trim(),
          reason,
          reason_details: details,
          remedy,
          shipping_paid_by_vendor: orderError ? false : vendorPays,
          items: chosen.map(({ it, line }) => ({
            grn_item: it.id,
            quantity: line.quantity,
            // always sent: the backend fills the PO price on create but not on edit
            unit_value: line.unit_value || it.unit_price,
          })),
        },
      });
      toast.success(editId ? "Return updated." : `Return ${rec.return_number} raised.`);
      router.push(AdminRoutes.GOODS_RETURN_DETAIL.replace(":id", rec.id));
    } catch (e) {
      setProblems(problemsOf(e));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const setLine = (id: number, patch: Partial<Line>) =>
    setLines((l) => ({ ...l, [String(id)]: { ...{ quantity: "", unit_value: "" }, ...l[String(id)], ...patch } }));

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={editId ? AdminRoutes.GOODS_RETURN_DETAIL.replace(":id", editId) : AdminRoutes.GOODS_RETURNS}
        title={editId ? `Edit ${existing?.return_number || "return"}` : "Return / Repair to Vendor"}
        subtitle="Choose the goods received note, the items and quantities going back, and why. The vendor's RGA number is needed before the return can be authorised."
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />

      <SectionCard title="Goods received note">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="GRN" required>
            <select className={inputClass} value={grn} disabled={!!editId} onChange={(e) => { setGrn(e.target.value); setLines({}); }}>
              <option value="">{grnsLoading ? "Loading..." : "Choose a goods received note"}</option>
              {grns.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.number} - {g.vendor || "vendor"} {g.po ? `(PO ${g.po})` : ""}
                </option>
              ))}
            </select>
          </Field>
          {grnData && (
            <div className="grid grid-cols-2 gap-2 rounded-md bg-gray-50 p-3 text-sm">
              <span className="text-gray-500">Vendor</span>
              <span>{grnData.vendor || "-"}</span>
              <span className="text-gray-500">Purchase order</span>
              <span>{grnData.po_number || "-"}</span>
              <span className="text-gray-500">Store</span>
              <span>{grnData.store || "-"}</span>
            </div>
          )}
        </div>
      </SectionCard>

      {grn && (
        <SectionCard title="Items to return" subtitle="Only items received on this GRN, and never more than was received less what has already gone back.">
          {grnLoading ? (
            <p className="text-sm text-gray-500">Loading the GRN...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="py-2 pr-3">Item</th>
                    <th className="py-2 pr-3">Unit</th>
                    <th className="py-2 pr-3 text-right">Received</th>
                    <th className="py-2 pr-3 text-right">Already returned</th>
                    <th className="py-2 pr-3">Quantity to return</th>
                    <th className="py-2 pr-3">Unit value</th>
                    <th className="py-2 text-right">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {grnData?.items.map((it) => {
                    const line = lines[String(it.id)];
                    const max = it.received - (alreadyReturned[String(it.id)] || 0);
                    const over = Number(line?.quantity || 0) > max;
                    return (
                      <tr key={it.id} className="border-t border-gray-100">
                        <td className="py-2 pr-3 font-medium">{it.name}</td>
                        <td className="py-2 pr-3">{it.uom || "-"}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">{qty(it.received)}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">{qty(alreadyReturned[String(it.id)] || 0)}</td>
                        <td className="py-2 pr-3">
                          <input
                            type="number"
                            min={0}
                            max={max}
                            className={`${inputClass} !w-28 ${over ? "border-red-400" : ""}`}
                            value={line?.quantity || ""}
                            onChange={(e) => setLine(it.id, { quantity: e.target.value })}
                            aria-label={`Quantity of ${it.name} to return`}
                          />
                        </td>
                        <td className="py-2 pr-3">
                          <input
                            type="number"
                            min={0}
                            className={`${inputClass} !w-32`}
                            placeholder={String(it.unit_price)}
                            value={line?.unit_value || ""}
                            onChange={(e) => setLine(it.id, { unit_value: e.target.value })}
                            aria-label={`Unit value of ${it.name}`}
                          />
                        </td>
                        <td className="py-2 text-right tabular-nums">
                          {line?.quantity ? money(Number(line.quantity) * Number(line.unit_value || it.unit_price)) : "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-gray-200 font-semibold">
                    <td colSpan={6} className="py-2 text-right">Total value returned</td>
                    <td className="py-2 text-right tabular-nums">{money(total)}</td>
                  </tr>
                </tfoot>
              </table>
              {lineProblem.length > 0 && <ServerProblems title="Check the quantities" problems={lineProblem} />}
              <p className="mt-2 text-xs text-gray-500">Unit value defaults to the purchase order price when left blank.</p>
            </div>
          )}
        </SectionCard>
      )}

      <SectionCard title="Reason and remedy">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Vendor's RGA number" help="The Returned Goods Authorization number the vendor gives. Needed before AHNi authorises the return.">
            <input className={inputClass} value={rga} onChange={(e) => setRga(e.target.value)} />
          </Field>
          <Field label="Reason" required>
            <select className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="">Choose a reason</option>
              {RETURN_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Remedy wanted" required>
            <select className={inputClass} value={remedy} onChange={(e) => setRemedy(e.target.value)}>
              {RETURN_REMEDIES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Return shipping">
            <label className="flex items-center gap-2 pt-2 text-sm">
              <input type="checkbox" checked={orderError ? false : vendorPays} disabled={orderError} onChange={(e) => setVendorPays(e.target.checked)} />
              Shipping paid by the vendor
            </label>
            {orderError && <p className="text-xs text-gray-500">AHNi pays shipping when the return is due to its own ordering error.</p>}
          </Field>
          <div className="md:col-span-2">
            <Field label="Details">
              <textarea className={`${inputClass} h-24`} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="What is wrong with the goods" />
            </Field>
          </div>
        </div>
      </SectionCard>

      <InfoNote>
        After saving, someone other than you authorises the return. The store then marks it returned (the stock leaves the store), and it is
        closed when the vendor replaces, repairs, credits or refunds.
      </InfoNote>
      <div className="flex justify-end">
        <ReasonButton disabledReason={disabledReason} onClick={submit}>
          {editId ? "Save changes" : "Raise return"}
        </ReasonButton>
      </div>
    </div>
  );
}
