import SupervisionEvaluationForm from "@/features/programs/components/evaluation/SupervisionEvaluationForm";
import BackNavigation from "@/components/BackNavigation";

export default function SupervisionEvaluationCreatePage() {
  return (
    <div>
      <div className="px-6 pt-6">
        <BackNavigation />
      </div>
      <SupervisionEvaluationForm />
    </div>
  );
}
