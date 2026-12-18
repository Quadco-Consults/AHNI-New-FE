"use client";

/** The interviewer's recommendation, as the checklist at the foot of AHNi's Interview Assessment Sheet. */
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { RECOMMENDATION_OPTIONS, type RecommendationValue } from "@/utils/interviewRecommendation";

export default function RecommendationChecklist({
  value,
  onChange,
  error,
  disabled,
}: {
  value: RecommendationValue;
  onChange: (v: RecommendationValue) => void;
  error?: string;
  disabled?: boolean;
}) {
  const set = (patch: Partial<RecommendationValue>) => onChange({ ...value, ...patch });
  return (
    <div className="space-y-2">
      <Label className="font-semibold">
        Recommendation <span className="text-red-600">*</span>
      </Label>
      <p className="text-xs text-gray-500">Tick one, as on the interview assessment sheet.</p>
      <RadioGroup
        value={value.recommendation_choice}
        onValueChange={(v) => set({ recommendation_choice: v as RecommendationValue["recommendation_choice"] })}
        className="space-y-1"
        disabled={disabled}
      >
        {RECOMMENDATION_OPTIONS.map((o) => (
          <div key={o.value} className="rounded-md border px-3 py-2">
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <RadioGroupItem value={o.value} />
              <span>{o.label}</span>
            </label>
            {o.value === "FOLLOW_UP" && value.recommendation_choice === "FOLLOW_UP" && (
              <Input
                className="mt-2"
                placeholder="Who should the follow-up be with?"
                value={value.follow_up_with}
                onChange={(e) => set({ follow_up_with: e.target.value })}
                disabled={disabled}
              />
            )}
            {o.value === "REFER" && value.recommendation_choice === "REFER" && (
              <Input
                className="mt-2"
                placeholder="Which position?"
                value={value.refer_to_position}
                onChange={(e) => set({ refer_to_position: e.target.value })}
                disabled={disabled}
              />
            )}
          </div>
        ))}
      </RadioGroup>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
