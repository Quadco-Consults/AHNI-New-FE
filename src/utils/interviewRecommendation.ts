/**
 * The recommendation checklist at the foot of AHNi's Interview Assessment Sheet (exactly the form's five
 * options), ticked by each interviewer. Server: commons/interview_recommendation.py.
 */
import type { AhniPdf } from "@/utils/ahniPdf";

export type RecommendationChoice = "NO_MATCH" | "HOLD" | "FOLLOW_UP" | "REFER" | "HIRE";

export const RECOMMENDATION_OPTIONS: { value: RecommendationChoice; label: string }[] = [
  { value: "NO_MATCH", label: "Interview No Match" },
  { value: "HOLD", label: "Hold for End of Interview Process" },
  { value: "FOLLOW_UP", label: "Schedule Follow-up Interview" },
  { value: "REFER", label: "Refer to Another Position" },
  { value: "HIRE", label: "Recommend for Hire" },
];

export type RecommendationValue = {
  recommendation_choice: RecommendationChoice | "";
  follow_up_with: string;
  refer_to_position: string;
};

export const EMPTY_RECOMMENDATION: RecommendationValue = { recommendation_choice: "", follow_up_with: "", refer_to_position: "" };

export const recommendationLabel = (v?: string | null) => RECOMMENDATION_OPTIONS.find((o) => o.value === v)?.label || "";

/** "Schedule Follow-up Interview (with Dr Musa)" / "Refer to Another Position (M&E Officer)" */
export function recommendationText(r?: Partial<RecommendationValue> | null) {
  if (!r?.recommendation_choice) return "";
  const base = recommendationLabel(r.recommendation_choice);
  if (r.recommendation_choice === "FOLLOW_UP" && r.follow_up_with) return `${base} (with ${r.follow_up_with})`;
  if (r.recommendation_choice === "REFER" && r.refer_to_position) return `${base} (${r.refer_to_position})`;
  return base;
}

/** What's missing before the form can be submitted, or "". */
export function recommendationProblem(r: RecommendationValue) {
  if (!r.recommendation_choice) return "Tick a recommendation.";
  if (r.recommendation_choice === "FOLLOW_UP" && !r.follow_up_with.trim()) return "Say who the follow-up interview should be with.";
  if (r.recommendation_choice === "REFER" && !r.refer_to_position.trim()) return "Name the position to refer the candidate to.";
  return "";
}

/** The checklist as printed on the AHNi sheet, the chosen box ticked. */
export function addRecommendationChecklist(pdf: AhniPdf, r?: Partial<RecommendationValue> | null) {
  pdf.table(
    ["", "Recommendation"],
    RECOMMENDATION_OPTIONS.map((o) => {
      const ticked = r?.recommendation_choice === o.value;
      let label = o.label;
      if (o.value === "FOLLOW_UP") label += ` (with ${ticked && r?.follow_up_with ? r.follow_up_with : "            "})`;
      if (o.value === "REFER") label = `Refer to the position of (${ticked && r?.refer_to_position ? r.refer_to_position : "      "})`;
      const styles = { cellPadding: 1, fontSize: 9 }; // compact, so the signature lines stay on the same page
      return [{ content: ticked ? "X" : " ", styles }, { content: label, styles }]; // an empty box when not ticked, as on the form
    }),
    { 0: { cellWidth: 10, halign: "center", fontStyle: "bold" } }
  );
}
