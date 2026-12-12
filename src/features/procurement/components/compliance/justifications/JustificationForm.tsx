"use client";

/**
 * Create / edit a procurement justification (Manual 4.5.4, 4.5.5, 4.12, 4.23, 4.24). Links and
 * type can be passed in the query string (?type=&purchase_request=&solicitation=&purchase_order=
 * &vendor=) from the purchase request, RFQ and purchase order screens.
 */
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import GoBack from "@/components/GoBack";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { LoadingSpinner } from "@/components/Loading";
import {
  JUSTIFICATION_TYPES,
  JustificationType,
  ProcurementJustification,
  problemsOf,
  useJustification,
  useRecordOptions,
  useSaveJustification,
  useVendorOptions,
} from "@/features/procurement/controllers/complianceController";
import { Field, InfoNote, PolicyProblems, SectionCard, inputClass } from "../ComplianceUi";

type FormState = {
  justification_type: JustificationType | "";
  title: string;
  reason: string;
  waived_rules: string;
  purchase_request: string;
  solicitation: string;
  purchase_order: string;
  vendor: string;
  not_due_to_poor_planning: boolean;
  unintentional_deviation: boolean;
  incident_date: string;
  supporting_document: string;
};

const EMPTY: FormState = {
  justification_type: "",
  title: "",
  reason: "",
  waived_rules: "",
  purchase_request: "",
  solicitation: "",
  purchase_order: "",
  vendor: "",
  not_due_to_poor_planning: false,
  unintentional_deviation: false,
  incident_date: "",
  supporting_document: "",
};

export const needsVendor = (t: string) => t === "SINGLE_SOURCE" || t === "SOLE_SOURCE";
export const needsPlanningConfirmation = (t: string) =>
  t === "SINGLE_SOURCE" || t === "EMERGENCY_HUMANITARIAN" || t === "EMERGENCY_OPERATIONAL";
export const isNoteToFile = (t: string) => t === "NOTE_TO_FILE";
export const isSupplementary = (t: string) => t === "SUPPLEMENTARY_ORDER";

/** What the backend will refuse at submission (endpoints/compliance.py submit), as sentences. */
export function submitBlockers(j: Partial<ProcurementJustification>): string[] {
  const t = String(j.justification_type || "");
  const out: string[] = [];
  if (needsPlanningConfirmation(t) && !j.not_due_to_poor_planning)
    out.push("Confirm the need does not come from poor planning, late start-up or misjudged lead times (Manual 4.5.5, 4.24).");
  if (isNoteToFile(t) && !(j.unintentional_deviation && j.incident_date))
    out.push("A note to file needs the confirmation that the deviation was unintentional and the date it happened (Manual 4.23).");
  if (needsVendor(t) && !j.vendor) out.push("Name the supplier the purchase would be made from (Manual 4.5.4, 4.5.5).");
  return out;
}

export default function JustificationForm({ id }: { id?: string }) {
  const router = useRouter();
  const search = useSearchParams();
  const editing = !!id;
  const { data: existing, isLoading } = useJustification(id, editing);
  const save = useSaveJustification();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  const { data: vendors = [] } = useVendorOptions();
  const { data: prs = [] } = useRecordOptions("purchase-request");
  const { data: sols = [] } = useRecordOptions("solicitations");
  const { data: pos = [] } = useRecordOptions("purchase-order");

  useEffect(() => {
    if (editing && existing) {
      setForm({
        justification_type: existing.justification_type,
        title: existing.title || "",
        reason: existing.reason || "",
        waived_rules: existing.waived_rules || "",
        purchase_request: existing.purchase_request || "",
        solicitation: existing.solicitation || "",
        purchase_order: existing.purchase_order || "",
        vendor: existing.vendor || "",
        not_due_to_poor_planning: !!existing.not_due_to_poor_planning,
        unintentional_deviation: !!existing.unintentional_deviation,
        incident_date: existing.incident_date || "",
        supporting_document: existing.supporting_document || "",
      });
    }
  }, [editing, existing]);

  useEffect(() => {
    if (editing) return;
    const type = search?.get("type") as JustificationType | null;
    setForm((f) => ({
      ...f,
      justification_type: type && JUSTIFICATION_TYPES.some((t) => t.value === type) ? type : f.justification_type,
      purchase_request: search?.get("purchase_request") || f.purchase_request,
      solicitation: search?.get("solicitation") || f.solicitation,
      purchase_order: search?.get("purchase_order") || f.purchase_order,
      vendor: search?.get("vendor") || f.vendor,
    }));
  }, [editing, search]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));
  const typeInfo = JUSTIFICATION_TYPES.find((t) => t.value === form.justification_type);
  const t = form.justification_type;
  const locked = editing && existing && !["DRAFT", "REJECTED"].includes(existing.status);

  const approvedPos = useMemo(
    () => pos.filter((p: any) => ["APPROVED", "AGREED"].includes(String(p.status_level || "").toUpperCase())),
    [pos]
  );

  const errors: Partial<Record<keyof FormState, string>> = {};
  if (!t) errors.justification_type = "Choose the type of justification.";
  if (!form.title.trim()) errors.title = "Give the justification a title.";
  if (!form.reason.trim()) errors.reason = "Explain why the normal procedure cannot be followed.";
  if (isSupplementary(t) && !form.purchase_order) errors.purchase_order = "A supplementary order memo names the original purchase order (Manual 4.12).";
  if (t && !isSupplementary(t) && !form.purchase_request && !form.solicitation)
    errors.purchase_request = "Link the justification to the purchase request or the solicitation it is for.";
  const [touched, setTouched] = useState(false);
  const blockers = submitBlockers({ ...form, justification_type: t || undefined, vendor: form.vendor || null } as any);

  const onSave = async () => {
    setTouched(true);
    setProblems([]);
    if (Object.keys(errors).length) {
      // the messages sit under their fields, out of sight from the Save button
      toast.error(Object.values(errors)[0] as string);
      return;
    }
    const payload: Record<string, any> = {
      justification_type: t,
      title: form.title.trim(),
      reason: form.reason.trim(),
      waived_rules: form.waived_rules.trim() || null,
      purchase_request: form.purchase_request || null,
      solicitation: form.solicitation || null,
      purchase_order: form.purchase_order || null,
      vendor: form.vendor || null,
      not_due_to_poor_planning: form.not_due_to_poor_planning,
      unintentional_deviation: form.unintentional_deviation,
      incident_date: form.incident_date || null,
      supporting_document: form.supporting_document.trim() || null,
    };
    if (file) payload.supporting_document_file = file;
    try {
      const saved = await save.mutateAsync({ id, payload });
      toast.success(editing ? "Justification saved." : "Justification saved as a draft. Submit it when it is complete.");
      const newId = (saved as any)?.id || id;
      router.push(newId ? `/dashboard/procurement/compliance/justifications/${newId}` : "/dashboard/procurement/compliance/justifications");
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  if (editing && isLoading) return <LoadingSpinner />;

  const select = (name: keyof FormState, options: { value: string; label: string }[], placeholder: string, disabled = false) => (
    <select
      className={inputClass}
      value={String(form[name] || "")}
      disabled={disabled || !!locked}
      onChange={(e) => set(name, e.target.value as any)}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );

  return (
    <div className="space-y-5 p-1">
      <div className="flex items-center gap-3">
        <GoBack />
        <div>
          <h1 className="text-xl font-semibold text-gray-900">{editing ? "Edit procurement justification" : "New procurement justification"}</h1>
          <p className="text-sm text-gray-500">
            Approved by the Managing Director before it takes effect (Manual 4.5.4, 4.5.5, 4.12, 4.23, 4.24).
          </p>
        </div>
      </div>

      {locked && (
        <PolicyProblems tone="warning" title="This justification can no longer be edited" problems={[`It is ${existing?.status.toLowerCase()}. Only a draft or rejected justification can be changed.`]} />
      )}
      <PolicyProblems problems={problems} title="The justification was not saved" onDismiss={() => setProblems([])} />

      <SectionCard title="Type and purpose">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Type" required error={touched ? errors.justification_type : null} help={typeInfo?.help}>
            {select(
              "justification_type",
              JUSTIFICATION_TYPES.map((j) => ({ value: j.value, label: `${j.label} (Manual ${j.section})` })),
              "Choose a type",
              editing
            )}
          </Field>
          <Field label="Title" required error={touched ? errors.title : null}>
            <Input value={form.title} disabled={!!locked} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Single source for generator spare parts" />
          </Field>
          <div className="md:col-span-2">
            <Field label="Reason" required error={touched ? errors.reason : null} help="Why the normal procedure cannot be followed, with the facts the MD needs to decide.">
              <Textarea rows={5} value={form.reason} disabled={!!locked} onChange={(e) => set("reason", e.target.value)} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Procurement rule(s) set aside" help="e.g. 'three quotations (4.22)', 'national open tender advert period'. Leave blank for a supplementary order memo.">
              <Textarea rows={2} value={form.waived_rules} disabled={!!locked} onChange={(e) => set("waived_rules", e.target.value)} />
            </Field>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="What it is for"
        subtitle={isSupplementary(t) ? "A supplementary order memo is for an approved original purchase order (Manual 4.12)." : "Link it to the purchase request or solicitation; it then applies to the purchase it covers."}
      >
        <div className="grid gap-5 md:grid-cols-2">
          {isSupplementary(t) ? (
            <Field label="Original purchase order" required error={touched ? errors.purchase_order : null} help="Only approved purchase orders are listed.">
              {select(
                "purchase_order",
                approvedPos.map((p: any) => ({ value: p.id, label: `${p.purchase_order_number || p.id} - ${p.vendor_detail?.company_name || p.vendor_name || ""}` })),
                "Choose the original order"
              )}
            </Field>
          ) : (
            <>
              <Field label="Purchase request" error={touched ? errors.purchase_request : null}>
                {select("purchase_request", prs.map((p: any) => ({ value: p.id, label: `${p.ref_number || p.id}${p.status ? ` (${p.status})` : ""}` })), "None")}
              </Field>
              <Field label="Solicitation (RFQ / RFP)">
                {select("solicitation", sols.map((s: any) => ({ value: s.id, label: `${s.rfq_id || s.rfp_id || ""} ${s.title || ""}`.trim() })), "None")}
              </Field>
            </>
          )}
          {needsVendor(t) && (
            <Field label="Proposed supplier" required help="Needed before you can submit (Manual 4.5.4, 4.5.5).">
              {select("vendor", vendors.map((v) => ({ value: v.id, label: v.company_name })), "Choose the supplier")}
            </Field>
          )}
        </div>
      </SectionCard>

      {(needsPlanningConfirmation(t) || isNoteToFile(t)) && (
        <SectionCard title="Confirmations" subtitle="Needed before the justification can be submitted to the Managing Director.">
          <div className="space-y-4">
            {needsPlanningConfirmation(t) && (
              <label className="flex items-start gap-3 text-sm">
                <Checkbox
                  checked={form.not_due_to_poor_planning}
                  disabled={!!locked}
                  onCheckedChange={(v) => set("not_due_to_poor_planning", !!v)}
                  className="mt-0.5"
                />
                <span>
                  The need does not come from poor planning, a late start-up or misjudged lead times. Those are not grounds for
                  single source or emergency procurement (Manual 4.5.5, 4.24).
                </span>
              </label>
            )}
            {isNoteToFile(t) && (
              <>
                <label className="flex items-start gap-3 text-sm">
                  <Checkbox
                    checked={form.unintentional_deviation}
                    disabled={!!locked}
                    onCheckedChange={(v) => set("unintentional_deviation", !!v)}
                    className="mt-0.5"
                  />
                  <span>
                    The deviation was unintentional and unavoidable. A note to file cannot be used to change a procedure on
                    purpose (Manual 4.23).
                  </span>
                </label>
                <div className="max-w-xs">
                  <Field label="Date the deviation happened" required>
                    <Input type="date" value={form.incident_date} disabled={!!locked} onChange={(e) => set("incident_date", e.target.value)} />
                  </Field>
                </div>
              </>
            )}
          </div>
        </SectionCard>
      )}

      <SectionCard title="Supporting document" subtitle="Quotations, the sole distributor letter, incident report, or the memo itself.">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Upload a file" help={form.supporting_document ? "A new file replaces the current document." : undefined}>
            <input type="file" disabled={!!locked} onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" />
          </Field>
          <Field label="Or a link to the document">
            <Input value={form.supporting_document} disabled={!!locked} onChange={(e) => set("supporting_document", e.target.value)} placeholder="https://" />
          </Field>
        </div>
        {form.supporting_document && (
          <a href={form.supporting_document} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-blue-700 underline">
            Open the current document
          </a>
        )}
      </SectionCard>

      {t && blockers.length > 0 && (
        <InfoNote>
          You can save a draft now. Before it can be submitted: {blockers.join(" ")}
        </InfoNote>
      )}

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button onClick={onSave} disabled={save.isPending || !!locked}>
          {save.isPending ? "Saving..." : "Save draft"}
        </Button>
      </div>
    </div>
  );
}
