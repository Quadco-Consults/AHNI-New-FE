"use client";

/**
 * RFP scoring announced to suppliers with the solicitation (Manual 4.7, 4.9.2, 4.10.6): the
 * weights of the technical and financial scores (together 100%), the minimum technical score, and
 * the evaluation criteria with their weights in the technical score (together 100%). They are
 * frozen once the RFP is published. Fields: technical_weight, financial_weight,
 * minimum_technical_score, criteria_rows[{criteria, title, description, weight}].
 */
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetAllSolicitationEvaluationCriteria } from "@/features/modules/controllers";
import { Field, InfoNote, inputClass } from "../ComplianceUi";

export type CriteriaRow = { criteria: string; title?: string; description?: string; weight: string };

export const sumWeights = (vals: (string | number | null | undefined)[]) =>
  Math.round(vals.reduce<number>((a, v) => a + (Number(v) || 0), 0) * 100) / 100;

/** Client-side mirror of the RFP rules in compliance_service.solicitation_publish_problems. */
export function rfpScoringProblems(v: {
  technical_weight?: string;
  financial_weight?: string;
  criteria_rows?: CriteriaRow[];
}): string[] {
  const out: string[] = [];
  const tw = v.technical_weight === "" || v.technical_weight == null ? null : Number(v.technical_weight);
  const fw = v.financial_weight === "" || v.financial_weight == null ? null : Number(v.financial_weight);
  if (tw == null || fw == null || Math.round((tw + fw) * 100) !== 10000)
    out.push("State the weight of the technical and of the financial score; the two must add up to 100% (Manual 4.9.2, 4.10.6).");
  const rows = (v.criteria_rows || []).filter((r) => r.criteria);
  if (rows.some((r) => r.weight === "" || r.weight == null)) out.push("Give every evaluation criterion its weight.");
  else if (rows.length && sumWeights(rows.map((r) => r.weight)) !== 100)
    out.push(`The criteria weights add up to ${sumWeights(rows.map((r) => r.weight))}%; they must add up to 100% of the technical score (Manual 4.9.2).`);
  return out;
}

export default function RfpScoringFields({ locked = false }: { locked?: boolean }) {
  const form = useFormContext();
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "criteria_rows" });
  const tw = useWatch({ control: form.control, name: "technical_weight" });
  const fw = useWatch({ control: form.control, name: "financial_weight" });
  const rows = (useWatch({ control: form.control, name: "criteria_rows" }) || []) as CriteriaRow[];
  const { data: criteriaData } = useGetAllSolicitationEvaluationCriteria({ page: 1, size: 500 });
  const criteriaOptions: any[] = (criteriaData as any)?.data?.results || (criteriaData as any)?.results || [];
  const total = sumWeights([tw, fw]);
  const criteriaTotal = sumWeights(rows.map((r) => r.weight));

  return (
    <div className="space-y-5 rounded-lg border border-gray-200 p-6">
      <div>
        <h5 className="text-lg font-medium text-gray-900">Scoring (announced to suppliers)</h5>
        <p className="text-sm text-gray-600">
          The award goes to the technically acceptable proposal with the highest combined score, using the weights stated here
          (Manual 4.9.2, 4.10.6). They cannot change once the RFP is published (Manual 4.7).
        </p>
      </div>
      {locked && <InfoNote>The RFP has been published: the scoring and criteria are locked (Manual 4.7).</InfoNote>}
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Technical score weight (%)" required>
          <input type="number" min={0} max={100} step="0.01" className={inputClass} disabled={locked} {...form.register("technical_weight")} />
        </Field>
        <Field label="Financial score weight (%)" required>
          <input type="number" min={0} max={100} step="0.01" className={inputClass} disabled={locked} {...form.register("financial_weight")} />
        </Field>
        <Field label="Minimum technical score" help="Proposals scoring below it are not technically acceptable (Manual 4.10.6).">
          <input type="number" min={0} max={100} step="0.01" className={inputClass} disabled={locked} {...form.register("minimum_technical_score")} />
        </Field>
      </div>
      <p className={`text-sm ${total === 100 ? "text-green-700" : "text-amber-700"}`}>
        Technical + financial = {total}%{total === 100 ? "" : " (must be 100%)"}
      </p>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h6 className="font-medium text-gray-800">Evaluation criteria and weights</h6>
          <span className={`text-sm ${!rows.length || criteriaTotal === 100 ? "text-gray-600" : "text-amber-700"}`}>
            Total {criteriaTotal}% of the technical score{rows.length && criteriaTotal !== 100 ? " (must be 100%)" : ""}
          </span>
        </div>
        {criteriaOptions.length === 0 && (
          <InfoNote>
            No evaluation criteria are set up yet. Add them under Procurement settings (evaluation criteria) to weight them here;
            otherwise describe them in the text below.
          </InfoNote>
        )}
        {fields.map((f, i) => (
          <div key={f.id} className="grid items-end gap-3 rounded-md border border-gray-100 p-3 md:grid-cols-[1.2fr_1fr_1.4fr_110px_auto]">
            <Field label="Criterion" required>
              <select className={inputClass} disabled={locked} {...form.register(`criteria_rows.${i}.criteria` as const)}>
                <option value="">Choose</option>
                {criteriaOptions.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Title">
              <input className={inputClass} disabled={locked} {...form.register(`criteria_rows.${i}.title` as const)} />
            </Field>
            <Field label="What is scored">
              <input className={inputClass} disabled={locked} {...form.register(`criteria_rows.${i}.description` as const)} />
            </Field>
            <Field label="Weight (%)" required>
              <input type="number" min={0} max={100} step="0.01" className={inputClass} disabled={locked} {...form.register(`criteria_rows.${i}.weight` as const)} />
            </Field>
            <Button type="button" variant="ghost" disabled={locked} onClick={() => remove(i)} aria-label="Remove criterion">
              <Trash2 size={16} />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={locked || criteriaOptions.length === 0}
          onClick={() => append({ criteria: "", title: "", description: "", weight: "" })}
        >
          <Plus size={14} /> Add criterion
        </Button>
      </div>
    </div>
  );
}
