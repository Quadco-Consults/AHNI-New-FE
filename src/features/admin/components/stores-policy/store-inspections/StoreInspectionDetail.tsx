"use client";

/** Store inspection count sheet: physical count against system quantity, condition and remark per
 * item; then submit (with a witness) and review by someone other than the inspector and witness. */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminRoutes } from "@/constants/RouterConstants";
import { cn } from "@/lib/utils";
import { problemsOf, useMe } from "@/lib/apiResource";
import {
  Field,
  KV,
  NoteDialog,
  PageHeader,
  ReasonButton,
  SectionCard,
  ServerProblems,
  StatusPill,
  Timeline,
  fmtDate,
  inputClass,
  qty,
} from "@/components/workflow/RecordUi";
import {
  CONDITIONS,
  INSPECTION_TONES,
  InspectionLine,
  storeInspections,
  useStaffOptions,
} from "@/features/admin/controllers/storesPolicyController";

type Edit = { physical_count: string; condition: string; remark: string };

export default function StoreInspectionDetail() {
  const { id } = useParams() as { id: string };
  const { data: r, isLoading, error } = storeInspections.useOne(id);
  const save = storeInspections.useSave();
  const act = storeInspections.useAction();
  const me = useMe();
  const { data: staff } = useStaffOptions();
  const [witness, setWitness] = useState("");
  const [general, setGeneral] = useState("");
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [dirty, setDirty] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [onlyVariance, setOnlyVariance] = useState(false);

  useEffect(() => {
    if (!r) return;
    setWitness(r.witnessed_by || "");
    setGeneral(r.general_condition || "");
    setEdits(
      Object.fromEntries(
        r.lines.map((l) => [l.item, { physical_count: l.physical_count === null ? "" : String(Number(l.physical_count)), condition: l.condition, remark: l.remark }])
      )
    );
    setDirty(false);
  }, [r]);

  const editable = r?.status === "DRAFT";
  const variance = (l: InspectionLine) => {
    const pc = edits[l.item]?.physical_count;
    return pc === "" || pc === undefined ? null : Number(pc) - Number(l.system_quantity);
  };
  const uncounted = useMemo(() => (r?.lines || []).filter((l) => (edits[l.item]?.physical_count ?? "") === "").length, [r, edits]);
  const withVariance = (r?.lines || []).filter((l) => (variance(l) ?? 0) !== 0).length;

  const persist = async () => {
    await save.mutateAsync({
      id,
      payload: {
        witnessed_by: witness || null,
        general_condition: general,
        lines: (r?.lines || []).map((l) => ({
          item: l.item,
          physical_count: edits[l.item]?.physical_count === "" ? null : edits[l.item]?.physical_count,
          condition: edits[l.item]?.condition || "GOOD",
          remark: edits[l.item]?.remark || "",
        })),
      },
    });
    setDirty(false);
  };

  const onSave = async () => {
    setProblems([]);
    try {
      await persist();
      toast.success("Count sheet saved.");
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  const onSubmit = async () => {
    setProblems([]);
    try {
      if (dirty) await persist();
      const res = await act.mutateAsync({ id, action: "submit" });
      toast.success(res.message || "Submitted.");
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  if (isLoading) return <p className="p-6 text-sm text-gray-500">Loading...</p>;
  if (error || !r) return <p className="p-6 text-sm text-red-700">{(error as Error)?.message || "This inspection could not be loaded."}</p>;

  const busy = save.isPending || act.isPending ? "Working..." : null;
  const submitReason = !editable
    ? "Already submitted."
    : uncounted
    ? `Enter the physical count for every item (${uncounted} left).`
    : !witness
    ? "Name the witness to the count."
    : witness === r.inspected_by
    ? "The witness must be someone other than the inspector."
    : busy;
  const reviewReason =
    r.status !== "SUBMITTED"
      ? r.status === "REVIEWED"
        ? "Already reviewed."
        : "The inspection is reviewed after it is submitted."
      : me.id && (me.id === r.inspected_by || me.id === r.witnessed_by)
      ? "The inspector and the witness can't review their own count."
      : busy;
  const postReason =
    r.status !== "REVIEWED"
      ? "Variances go on the bin cards after the inspection is reviewed."
      : (r as any).variances_posted
      ? "Already on the bin cards."
      : !withVariance
      ? "The count agrees with the system; nothing to adjust."
      : me.id && (me.id === r.inspected_by || me.id === r.witnessed_by)
      ? "The inspector and the witness can't adjust stock for their own count."
      : busy;
  const onPost = async () => {
    setProblems([]);
    try {
      const res = await act.mutateAsync({ id, action: "post-variances" });
      toast.success(res.message || "Bin cards adjusted.");
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };
  const lines = onlyVariance ? r.lines.filter((l) => (variance(l) ?? 0) !== 0) : r.lines;
  const set = (item: string, patch: Partial<Edit>) => {
    setEdits((e) => ({ ...e, [item]: { ...e[item], ...patch } }));
    setDirty(true);
  };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={AdminRoutes.STORE_INSPECTIONS}
        backLabel="All inspections"
        title={`Store inspection ${r.report_number}`}
        status={<StatusPill status={r.status} tones={INSPECTION_TONES} />}
        subtitle={`${r.store_name}, ${fmtDate(r.inspection_date)}`}
        actions={
          <Link href={AdminRoutes.STORE_INSPECTION_DOCUMENT.replace(":id", r.id)}>
            <Button variant="outline">Inspection report</Button>
          </Link>
        }
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />

      <div className="grid gap-5 lg:grid-cols-3">
        <SectionCard title="Inspection" className="lg:col-span-2">
          <div className="grid gap-4 md:grid-cols-2">
            <KV k="Inspector" v={r.inspected_by_name} />
            {editable ? (
              <Field label="Witness" required help="Someone other than the inspector who watched the count.">
                <select className={inputClass} value={witness} onChange={(e) => { setWitness(e.target.value); setDirty(true); }}>
                  <option value="">Choose the witness</option>
                  {/* the witness watches the count, so staff at the store's office come first */}
                  {[true, false].map((here) => {
                    const office = (r as any).store_location_name as string | undefined;
                    const group = staff.filter((s: any) => s.id !== r.inspected_by && (!office || (s.locationName === office) === here));
                    if (!group.length || (!office && !here)) return null;
                    return (
                      <optgroup key={String(here)} label={!office ? "Staff" : here ? `At ${office}` : "Other offices"}>
                        {group.map((s: any) => (
                          <option key={s.id} value={s.id}>
                            {s.name} {s.position ? `(${s.position})` : ""}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </Field>
            ) : (
              <KV k="Witness" v={r.witnessed_by_name} />
            )}
            <div className="md:col-span-2">
              {editable ? (
                <Field label="General condition of the store" help="Storage, security, cleanliness, fire safety.">
                  <textarea className={`${inputClass} h-20`} value={general} onChange={(e) => { setGeneral(e.target.value); setDirty(true); }} />
                </Field>
              ) : (
                <KV k="General condition" v={r.general_condition} />
              )}
            </div>
            {r.review_note && (
              <div className="md:col-span-2">
                <KV k="Review note" v={r.review_note} />
              </div>
            )}
          </div>
        </SectionCard>
        <div className="space-y-5">
          <SectionCard title="Workflow">
            <Timeline
              steps={[
                { label: "Counted", by: r.inspected_by_name, on: r.inspection_date, done: r.status !== "DRAFT", current: r.status === "DRAFT" },
                { label: "Submitted with a witness", by: r.witnessed_by_name, done: r.status !== "DRAFT" },
                { label: "Reviewed", by: r.reviewed_by_name, on: r.reviewed_at, done: r.status === "REVIEWED", current: r.status === "SUBMITTED" },
              ]}
            />
          </SectionCard>
          <SectionCard title="Actions">
            <div className="flex flex-col gap-3">
              {editable && (
                <ReasonButton variant="outline" disabledReason={!dirty ? "No changes to save." : busy} onClick={onSave}>
                  Save count sheet
                </ReasonButton>
              )}
              <ReasonButton disabledReason={submitReason} onClick={onSubmit}>
                Submit for review
              </ReasonButton>
              <ReasonButton variant="outline" disabledReason={reviewReason} onClick={() => setReviewOpen(true)}>
                Review
              </ReasonButton>
              <ReasonButton variant="outline" disabledReason={postReason} onClick={onPost}>
                Post variances to the bin cards
              </ReasonButton>
            </div>
          </SectionCard>
        </div>
      </div>

      <SectionCard
        title="Count sheet"
        subtitle={`${r.lines.length} item(s); ${uncounted} not yet counted; ${withVariance} with a variance.`}
        actions={
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyVariance} onChange={(e) => setOnlyVariance(e.target.checked)} /> Only items with a variance
          </label>
        }
      >
        {r.lines.length === 0 ? (
          <p className="text-sm text-gray-500">This store holds no items.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3 text-right">System qty</th>
                  <th className="py-2 pr-3">Physical count</th>
                  <th className="py-2 pr-3 text-right">Variance</th>
                  <th className="py-2 pr-3">Condition</th>
                  <th className="py-2">Remark</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l) => {
                  const v = variance(l);
                  const e = edits[l.item] || { physical_count: "", condition: "GOOD", remark: "" };
                  return (
                    <tr key={l.id} className={cn("border-t border-gray-100", v !== null && v !== 0 && "bg-red-50")}>
                      <td className="py-2 pr-3 font-medium">{l.item_name}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{qty(l.system_quantity)}</td>
                      <td className="py-2 pr-3">
                        {editable ? (
                          <input
                            type="number"
                            min={0}
                            className={`${inputClass} !w-28`}
                            value={e.physical_count}
                            onChange={(ev) => set(l.item, { physical_count: ev.target.value })}
                            aria-label={`Physical count of ${l.item_name}`}
                          />
                        ) : (
                          qty(l.physical_count)
                        )}
                      </td>
                      <td className={cn("py-2 pr-3 text-right tabular-nums", v ? "font-semibold text-red-700" : "text-gray-600")}>
                        {v === null ? "-" : v > 0 ? `+${qty(v)}` : qty(v)}
                      </td>
                      <td className="py-2 pr-3">
                        {editable ? (
                          <select className={`${inputClass} !w-40`} value={e.condition} onChange={(ev) => set(l.item, { condition: ev.target.value })}>
                            {CONDITIONS.map((c) => (
                              <option key={c.value} value={c.value}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          CONDITIONS.find((c) => c.value === l.condition)?.label
                        )}
                      </td>
                      <td className="py-2">
                        {editable ? (
                          <input className={inputClass} value={e.remark} onChange={(ev) => set(l.item, { remark: ev.target.value })} aria-label={`Remark for ${l.item_name}`} />
                        ) : (
                          l.remark || "-"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <NoteDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        title="Review the inspection"
        description="Record any follow-up: write-offs, investigations of variances, repairs to the store."
        label="Review note"
        confirmLabel="Mark reviewed"
        busy={act.isPending}
        onConfirm={async (note) => {
          setProblems([]);
          try {
            const res = await act.mutateAsync({ id, action: "review", payload: { note } });
            toast.success(res.message || "Reviewed.");
            setReviewOpen(false);
          } catch (e) {
            setProblems(problemsOf(e));
            setReviewOpen(false);
          }
        }}
      />
    </div>
  );
}
