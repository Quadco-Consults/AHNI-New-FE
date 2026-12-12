"use client";
import { ddBase } from "@/features/procurement/utils/solicitationRoutes";

/**
 * Record the due diligence on a supplier to be awarded (Manual 4.10.10, 4.22): debarment,
 * terrorism (OFAC) and SAM searches, evidence, result and, at N30,000,000 and above, reference
 * checks. Opened from the CBA and purchase order screens with ?vendor=&cba=&solicitation=
 * &purchase_request=&award_value= filled in.
 */
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import GoBack from "@/components/GoBack";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { LoadingSpinner } from "@/components/Loading";
import {
  DueDiligenceResult,
  REFERENCE_CHECK_THRESHOLD,
  naira,
  problemsOf,
  useDueDiligence,
  useRecordOptions,
  useSaveDueDiligence,
  useVendorOptions,
} from "@/features/procurement/controllers/complianceController";
import { Field, InfoNote, OkNote, PolicyProblems, SectionCard, inputClass } from "../ComplianceUi";

type FormState = {
  vendor: string;
  cba: string;
  solicitation: string;
  purchase_request: string;
  debarment_search_done: boolean;
  terrorism_search_done: boolean;
  sam_search_done: boolean;
  performed_on: string;
  result: DueDiligenceResult;
  evidence_document: string;
  award_value: string;
  reference_checks_done: boolean;
  reference_check_notes: string;
  notes: string;
};

const today = () => new Date().toISOString().slice(0, 10);

export default function DueDiligenceForm({ id }: { id?: string }) {
  const router = useRouter();
  const search = useSearchParams();
  const editing = !!id;
  const { data: existing, isLoading } = useDueDiligence(id, editing);
  const save = useSaveDueDiligence();
  const lockedReason: string | null = (existing as any)?.locked_reason || null;
  const { data: vendors = [] } = useVendorOptions();
  const { data: cbas = [] } = useRecordOptions("cba");
  const { data: sols = [] } = useRecordOptions("solicitations");
  const { data: prs = [] } = useRecordOptions("purchase-request");
  const [file, setFile] = useState<File | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);
  const [form, setForm] = useState<FormState>({
    vendor: "",
    cba: "",
    solicitation: "",
    purchase_request: "",
    debarment_search_done: false,
    terrorism_search_done: false,
    sam_search_done: false,
    performed_on: today(),
    result: "PENDING",
    evidence_document: "",
    award_value: "",
    reference_checks_done: false,
    reference_check_notes: "",
    notes: "",
  });

  useEffect(() => {
    if (editing && existing) {
      setForm({
        vendor: existing.vendor || "",
        cba: existing.cba || "",
        solicitation: existing.solicitation || "",
        purchase_request: existing.purchase_request || "",
        debarment_search_done: !!existing.debarment_search_done,
        terrorism_search_done: !!existing.terrorism_search_done,
        sam_search_done: !!existing.sam_search_done,
        performed_on: existing.performed_on || today(),
        result: existing.result,
        evidence_document: existing.evidence_document || "",
        award_value: existing.award_value || "",
        reference_checks_done: !!existing.reference_checks_done,
        reference_check_notes: existing.reference_check_notes || "",
        notes: existing.notes || "",
      });
    }
  }, [editing, existing]);

  useEffect(() => {
    if (editing) return;
    setForm((f) => ({
      ...f,
      vendor: search?.get("vendor") || f.vendor,
      cba: search?.get("cba") || f.cba,
      solicitation: search?.get("solicitation") || f.solicitation,
      purchase_request: search?.get("purchase_request") || f.purchase_request,
      award_value: search?.get("award_value") || f.award_value,
    }));
  }, [editing, search]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));
  const allSearches = form.debarment_search_done && form.terrorism_search_done && form.sam_search_done;
  const value = Number(form.award_value || 0);
  const refsRequired = value >= REFERENCE_CHECK_THRESHOLD;

  const errors: Partial<Record<keyof FormState, string>> = {};
  if (!form.vendor) errors.vendor = "Choose the supplier.";
  if (!form.cba && !form.solicitation && !form.purchase_request)
    errors.cba = "Link the due diligence to the CBA, solicitation or purchase request of the award.";
  if (form.result === "CLEAR" && !allSearches)
    errors.result = "A result can only be clear once the debarment, terrorism (OFAC) and SAM searches are all done (Manual 4.10.10).";

  // what will keep the record from counting as clear (SupplierDueDiligence.problems)
  const pending: string[] = [];
  if (!allSearches) pending.push("the debarment, terrorism (OFAC) and SAM searches must all be recorded as done (4.10.10)");
  if (!form.evidence_document && !file) pending.push("the evidence of the searches must be attached");
  if (refsRequired && !form.reference_checks_done) pending.push(`reference checks are mandatory for an award of ${naira(REFERENCE_CHECK_THRESHOLD, 0)} and above (4.10.10)`);
  if (form.result !== "CLEAR") pending.push(`the result is ${form.result.toLowerCase()}, not clear`);

  const onSave = async () => {
    setTouched(true);
    setProblems([]);
    if (Object.keys(errors).length) return;
    const payload: Record<string, any> = {
      vendor: form.vendor,
      cba: form.cba || null,
      solicitation: form.solicitation || null,
      purchase_request: form.purchase_request || null,
      debarment_search_done: form.debarment_search_done,
      terrorism_search_done: form.terrorism_search_done,
      sam_search_done: form.sam_search_done,
      performed_on: form.performed_on || today(),
      result: form.result,
      evidence_document: form.evidence_document.trim() || null,
      award_value: form.award_value === "" ? null : form.award_value,
      reference_checks_done: form.reference_checks_done,
      reference_check_notes: form.reference_check_notes.trim() || null,
      notes: form.notes.trim() || null,
    };
    if (file) payload.evidence_file = file;
    try {
      await save.mutateAsync({ id, payload });
      toast.success("Due diligence saved.");
      const back = search?.get("return");
      router.push(back || ddBase());
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  if (editing && isLoading) return <LoadingSpinner />;

  const select = (name: keyof FormState, options: { value: string; label: string }[], placeholder: string) => (
    <select className={inputClass} value={String(form[name] || "")} onChange={(e) => set(name, e.target.value as any)}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );

  const check = (name: "debarment_search_done" | "terrorism_search_done" | "sam_search_done" | "reference_checks_done", label: string, help: string) => (
    <label className="flex items-start gap-3 text-sm">
      <Checkbox checked={form[name]} onCheckedChange={(v) => set(name, !!v)} className="mt-0.5" />
      <span>
        <span className="font-medium text-gray-900">{label}</span>
        <span className="block text-xs text-gray-500">{help}</span>
      </span>
    </label>
  );

  return (
    <div className="space-y-5 p-1">
      <div className="flex items-center gap-3">
        <GoBack />
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            {lockedReason ? "Supplier due diligence" : editing ? "Edit supplier due diligence" : "Record supplier due diligence"}
          </h1>
          {lockedReason && (
            <p className="mt-1 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {lockedReason}, so it can no longer be changed. Record a new search if one is needed.
            </p>
          )}
          <p className="text-sm text-gray-500">
            The supplier to be awarded is searched for debarment and terrorism in every band; a clear result is needed before
            the CBA is approved and before the purchase order is raised (Manual 4.10.10, 4.22).
          </p>
        </div>
      </div>

      <PolicyProblems problems={problems} title="The due diligence was not saved" onDismiss={() => setProblems([])} />

      <SectionCard title="Supplier and award">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Supplier" required error={touched ? errors.vendor : null}>
            {select("vendor", vendors.map((v) => ({ value: v.id, label: v.company_name })), "Choose the supplier")}
          </Field>
          <Field label="Award value (NGN)" help={`Filled from the CBA when left blank. Reference checks are required at ${naira(REFERENCE_CHECK_THRESHOLD, 0)} and above.`}>
            <Input type="number" min={0} step="0.01" value={form.award_value} onChange={(e) => set("award_value", e.target.value)} />
          </Field>
          <Field label="CBA" error={touched ? errors.cba : null} help="Link at least one of CBA, solicitation or purchase request.">
            {select("cba", cbas.map((c: any) => ({ value: c.id, label: `${c.solicitation?.rfq_id || c.title || "CBA"}${c.solicitation?.title ? ` - ${c.solicitation.title}` : ""}` })), "None")}
          </Field>
          <Field label="Solicitation">
            {select("solicitation", sols.map((s: any) => ({ value: s.id, label: `${s.rfq_id || ""} ${s.title || ""}`.trim() })), "None")}
          </Field>
          <Field label="Purchase request">
            {select("purchase_request", prs.map((p: any) => ({ value: p.id, label: p.ref_number || p.id })), "None")}
          </Field>
          <Field label="Searched on">
            <Input type="date" value={form.performed_on} onChange={(e) => set("performed_on", e.target.value)} />
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Searches (Manual 4.10.10)" subtitle="Tick each search once it is done and attach the printouts or screenshots as evidence.">
        <div className="grid gap-4 md:grid-cols-3">
          {check("debarment_search_done", "Debarment / exclusion list", "Donor and government exclusion lists")}
          {check("terrorism_search_done", "Terrorism (OFAC) sanctions", "US Treasury OFAC and UN sanctions lists")}
          {check("sam_search_done", "SAM.gov", "System for Award Management exclusions")}
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <Field label="Evidence (upload)" help={form.evidence_document ? "A new file replaces the current evidence." : "Search printouts or screenshots."}>
            <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" />
          </Field>
          <Field label="Or a link to the evidence">
            <Input value={form.evidence_document} onChange={(e) => set("evidence_document", e.target.value)} placeholder="https://" />
          </Field>
        </div>
        {form.evidence_document && (
          <a href={form.evidence_document} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-blue-700 underline">
            Open the current evidence
          </a>
        )}
      </SectionCard>

      <SectionCard
        title="Reference checks"
        subtitle={refsRequired ? `Mandatory: the award is ${naira(value)} (Manual 4.10.10).` : `Mandatory for an award of ${naira(REFERENCE_CHECK_THRESHOLD, 0)} and above (Manual 4.10.10).`}
      >
        <div className="space-y-4">
          {check("reference_checks_done", "Reference checks done", "Previous clients contacted about performance on similar contracts.")}
          <Field label="Reference check notes">
            <Textarea rows={3} value={form.reference_check_notes} onChange={(e) => set("reference_check_notes", e.target.value)} />
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Result">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Result" required error={touched ? errors.result : null} help="Clear only when every search is done and nothing adverse was found.">
            <select className={inputClass} value={form.result} onChange={(e) => set("result", e.target.value as DueDiligenceResult)}>
              <option value="PENDING">Pending</option>
              <option value="CLEAR" disabled={!allSearches}>
                Clear{!allSearches ? " (all three searches must be done)" : ""}
              </option>
              <option value="ADVERSE">Adverse (supplier found on a list)</option>
            </select>
          </Field>
          <Field label="Notes">
            <Textarea rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
        </div>
        <div className="mt-4">
          {pending.length === 0 ? (
            <OkNote>This record will count as a clear due diligence.</OkNote>
          ) : (
            <InfoNote>Not yet clear: {pending.join("; ")}.</InfoNote>
          )}
        </div>
      </SectionCard>

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button onClick={onSave} disabled={save.isPending || !!lockedReason}>
          {save.isPending ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}
