"use client";

/**
 * The purchase order fields the procurement manual adds (Manual 4.11, 4.12, 4.17): delivery date,
 * validity (60 days from issue), supplementary order (original order + approved memo) and
 * advance payment (at most 50%, against a bank guarantee). Controlled: the parent keeps the
 * value and adds it to the order it posts.
 */
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  MAX_ADVANCE_PAYMENT_PERCENT,
  PO_VALIDITY_DAYS,
  naira,
  useJustifications,
  useRecordOptions,
} from "@/features/procurement/controllers/complianceController";
import { Field, InfoNote, SectionCard, inputClass } from "../ComplianceUi";

export type PurchaseOrderPolicyValue = {
  delivery_date: string;
  validity_end_date: string;
  is_supplementary: boolean;
  original_purchase_order: string;
  supplementary_justification: string;
  advance_payment_percent: string;
  advance_payment_guarantee_document: string;
  advance_payment_guarantee_bank: string;
  advance_payment_guarantee_expiry: string;
};

export const EMPTY_PO_POLICY: PurchaseOrderPolicyValue = {
  delivery_date: "",
  validity_end_date: "",
  is_supplementary: false,
  original_purchase_order: "",
  supplementary_justification: "",
  advance_payment_percent: "",
  advance_payment_guarantee_document: "",
  advance_payment_guarantee_bank: "",
  advance_payment_guarantee_expiry: "",
};

/** What the form can tell before posting (the backend checks the rest). */
export function poPolicyProblems(v: PurchaseOrderPolicyValue): string[] {
  const out: string[] = [];
  const pct = Number(v.advance_payment_percent || 0);
  if (pct < 0 || pct > 100) out.push("The advance payment must be between 0% and 100% of the contract sum.");
  else if (pct > MAX_ADVANCE_PAYMENT_PERCENT)
    out.push(`An advance payment cannot exceed ${MAX_ADVANCE_PAYMENT_PERCENT}% of the contract sum (Manual 4.17); only proprietary suppliers engaged by an approved single or sole source may be paid more.`);
  if (pct > 0 && !v.advance_payment_guarantee_document.trim())
    out.push("An advance payment must be backed by an Advance Payment Guarantee from a reputable Nigerian bank; attach it (Manual 4.17).");
  if (v.is_supplementary && !v.original_purchase_order) out.push("Choose the original purchase order this supplementary order adds to (Manual 4.12).");
  if (v.is_supplementary && !v.supplementary_justification)
    out.push("A supplementary order needs its memo, reviewed by the Director of Operations and approved by the MD (Manual 4.12).");
  if (v.validity_end_date && v.validity_end_date < new Date().toISOString().slice(0, 10))
    out.push("The validity end date is in the past.");
  return out;
}

/** The fields to send with the order (empty values left out). */
export function poPolicyPayload(v: PurchaseOrderPolicyValue): Record<string, any> {
  const out: Record<string, any> = {};
  if (v.delivery_date) out.delivery_date = v.delivery_date;
  if (v.validity_end_date) out.validity_end_date = v.validity_end_date;
  if (v.is_supplementary) {
    out.original_purchase_order = v.original_purchase_order || null;
    out.supplementary_justification = v.supplementary_justification || null;
  }
  if (v.advance_payment_percent !== "") out.advance_payment_percent = v.advance_payment_percent;
  if (Number(v.advance_payment_percent || 0) > 0) {
    out.advance_payment_guarantee_document = v.advance_payment_guarantee_document.trim() || null;
    out.advance_payment_guarantee_bank = v.advance_payment_guarantee_bank.trim() || null;
    out.advance_payment_guarantee_expiry = v.advance_payment_guarantee_expiry || null;
  }
  return out;
}

export default function PurchaseOrderPolicyFields({
  value,
  onChange,
  contractSum,
  purchaseRequestId,
}: {
  value: PurchaseOrderPolicyValue;
  onChange: (v: PurchaseOrderPolicyValue) => void;
  contractSum?: number;
  purchaseRequestId?: string | null;
}) {
  const set = <K extends keyof PurchaseOrderPolicyValue>(k: K, v: PurchaseOrderPolicyValue[K]) => onChange({ ...value, [k]: v });
  const { data: pos = [] } = useRecordOptions("purchase-order", value.is_supplementary);
  const approvedPos = pos.filter(
    (p: any) =>
      ["APPROVED", "AGREED"].includes(String(p.status_level || "").toUpperCase()) &&
      (!purchaseRequestId || p.purchase_request === purchaseRequestId || p.purchase_request?.id === purchaseRequestId)
  );
  const { data: memos = [] } = useJustifications(
    { purchase_order: value.original_purchase_order || undefined, justification_type: "SUPPLEMENTARY_ORDER" },
    value.is_supplementary && !!value.original_purchase_order
  );
  const approvedMemos = memos.filter((m) => m.status === "APPROVED");
  const pct = Number(value.advance_payment_percent || 0);
  const advanceAmount = contractSum ? (contractSum * pct) / 100 : 0;

  return (
    <SectionCard
      title="Delivery, validity and payment terms (Manual 4.11, 4.12, 4.17)"
      subtitle="Checked when the order is saved; anything the policy does not allow is listed at the top of the form."
    >
      <div className="space-y-6">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Delivery due date" help="Liquidated damages of 1% of the contract sum run for each 5 working days of late delivery (Manual 4.21).">
            <Input type="date" value={value.delivery_date} onChange={(e) => set("delivery_date", e.target.value)} />
          </Field>
          <Field
            label="Valid until"
            help={`Leave blank: the order is valid for ${PO_VALIDITY_DAYS} days from issue, set when it is approved (Manual 4.11). It cannot be changed after approval.`}
          >
            <Input type="date" value={value.validity_end_date} onChange={(e) => set("validity_end_date", e.target.value)} />
          </Field>
        </div>

        <div className="space-y-3">
          <label className="flex items-start gap-3 text-sm">
            <Checkbox checked={value.is_supplementary} onCheckedChange={(c) => onChange({ ...value, is_supplementary: !!c, ...(c ? {} : { original_purchase_order: "", supplementary_justification: "" }) })} className="mt-0.5" />
            <span>
              <span className="font-medium text-gray-900">This is a supplementary purchase order</span>
              <span className="block text-xs text-gray-500">
                Adds more of the items on an approved order, for the same supplier and purchase request, above its approved amount
                (Manual 4.12). New items need a new purchase request.
              </span>
            </span>
          </label>
          {value.is_supplementary && (
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Original purchase order" required help="Approved orders on the same purchase request.">
                <select
                  className={inputClass}
                  value={value.original_purchase_order}
                  onChange={(e) => onChange({ ...value, original_purchase_order: e.target.value, supplementary_justification: "" })}
                >
                  <option value="">Choose the original order</option>
                  {approvedPos.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.purchase_order_number} - {p.vendor_detail?.company_name || p.vendor_name || ""}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Supplementary order memo" required help="Approved by the MD after the Director of Operations' review.">
                <select
                  className={inputClass}
                  value={value.supplementary_justification}
                  disabled={!value.original_purchase_order}
                  onChange={(e) => set("supplementary_justification", e.target.value)}
                >
                  <option value="">{value.original_purchase_order ? "Choose the approved memo" : "Choose the original order first"}</option>
                  {approvedMemos.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </Field>
              {value.original_purchase_order && approvedMemos.length === 0 && (
                <InfoNote className="md:col-span-2 border-amber-200 bg-amber-50 text-amber-900">
                  No approved supplementary order memo for this order{memos.length ? ` (${memos.length} not yet approved)` : ""}.{" "}
                  <Link
                    className="underline"
                    target="_blank"
                    href={`/dashboard/procurement/compliance/justifications/create?type=SUPPLEMENTARY_ORDER&purchase_order=${value.original_purchase_order}`}
                  >
                    Raise the memo
                  </Link>{" "}
                  and have it reviewed by the Director of Operations and approved by the MD first.
                </InfoNote>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Field
            label="Advance payment (% of the contract sum)"
            help={`At most ${MAX_ADVANCE_PAYMENT_PERCENT}%, against an Advance Payment Guarantee from a reputable Nigerian bank (Manual 4.17). Leave blank for none.`}
            error={pct > MAX_ADVANCE_PAYMENT_PERCENT ? `Above ${MAX_ADVANCE_PAYMENT_PERCENT}%: allowed only for a proprietary supplier engaged by an approved single or sole source (4.17.10).` : null}
          >
            <Input type="number" min={0} max={100} step="0.01" value={value.advance_payment_percent} onChange={(e) => set("advance_payment_percent", e.target.value)} />
          </Field>
          {pct > 0 && contractSum ? (
            <div className="self-end text-sm text-gray-700">Advance payable: {naira(advanceAmount)} of {naira(contractSum)}</div>
          ) : null}
        </div>
        {pct > 0 && (
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Guarantee document (link)" required error={!value.advance_payment_guarantee_document.trim() ? "Required with an advance payment (Manual 4.17)." : null}>
              <Input value={value.advance_payment_guarantee_document} onChange={(e) => set("advance_payment_guarantee_document", e.target.value)} placeholder="https://" />
            </Field>
            <Field label="Issuing bank">
              <Input value={value.advance_payment_guarantee_bank} onChange={(e) => set("advance_payment_guarantee_bank", e.target.value)} />
            </Field>
            <Field label="Guarantee expires on">
              <Input type="date" value={value.advance_payment_guarantee_expiry} onChange={(e) => set("advance_payment_guarantee_expiry", e.target.value)} />
            </Field>
          </div>
        )}
      </div>
    </SectionCard>
  );
}
