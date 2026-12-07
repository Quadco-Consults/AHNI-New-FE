"use client";

import GoBack from "@/components/GoBack";
import VendorEvaluationScoringForm from "../VendorEvaluationScoringForm";
import VendorsEvaluaionAndPerformanceAPI from "@/features/procurement/controllers/vendorPerformanceEvaluationController";
import { useRouter, useParams } from "next/navigation";
import { Loading } from "@/components/Loading";
import { toast } from "sonner";

const InterviewForm = () => {
  const params = useParams();
  const router = useRouter();

  const { data: vendorEvaluationData, isLoading } =
    VendorsEvaluaionAndPerformanceAPI.useGetSingleVendorEvaluation(
      params?.id as string
    );

  const {
    submitVendorEvaluation: submitEvaluation,
    isLoading: isSubmitting,
  } = VendorsEvaluaionAndPerformanceAPI.useSubmitVendorEvaluation(
    params?.id as string
  );

  const handleSubmit = async (evaluationData: any) => {
    // Map the new scoring form data to the backend expected format
    const payload = {
      evaluator_recommendation: evaluationData.evaluator_recommendation,
      criteria_scores: evaluationData.criteria.map((criterion: any) => ({
        criteria: criterion.id,
        value: criterion.score,
      })),
      comments: evaluationData.general_comments,
    };

    try {
      await submitEvaluation(payload);
      toast.success("Scores submitted. The supervisor decides next.");
      router.back();
    } catch (error) {
      console.error("Evaluation submission error:", error);
      const d = (error as any)?.response?.data;
      toast.error(d?.detail || d?.non_field_errors?.[0] || "The scores could not be submitted.");
      throw error; // Re-throw to let the scoring form handle it
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <GoBack />
        <Loading />
      </div>
    );
  }

  const vendorName = vendorEvaluationData?.data?.vendor?.name || "Unknown Vendor";
  const service = vendorEvaluationData?.data?.service || "General Service";

  return (
    <div className="flex flex-col gap-4">
      <GoBack />
      <VendorEvaluationScoringForm
        vendorName={vendorName}
        service={service}
        evaluationId={params?.id as string}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
      />
    </div>
  );
};

export default InterviewForm;
