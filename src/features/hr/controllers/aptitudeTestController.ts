/**
 * Aptitude Test Management Controllers
 * Handles test questions, tests, assignments, and grading
 */

import { localISODate } from "@/utils/localDate";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import type {
  AptitudeTest,
  TestQuestion,
  ApplicantTestAssignment,
  ApplicantTestResult,
  TestStatistics,
  CreateTestQuestionForm,
  CreateAptitudeTestForm,
  AddQuestionToTestForm,
  BulkAssignTestForm,
  ManualGradeTestForm,
} from "../types";

const BASE_URL = "/hr/jobs";

// ==================== Test Questions ====================

export const useGetTestQuestions = (enabled = true) => {
  return useQuery({
    queryKey: ["test-questions"],
    queryFn: async () => {
      const response = await AxiosWithToken.get(`${BASE_URL}/test-questions/`);
      return response.data;
    },
    enabled,
  });
};

export const useCreateTestQuestion = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateTestQuestionForm) => {
      const response = await AxiosWithToken.post(`${BASE_URL}/test-questions/`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["test-questions"] });
      toast.success("Test question created successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to create test question");
    },
  });
};

export const useUpdateTestQuestion = (questionId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Partial<CreateTestQuestionForm>) => {
      const response = await AxiosWithToken.patch(
        `${BASE_URL}/test-questions/${questionId}/`,
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["test-questions"] });
      queryClient.invalidateQueries({ queryKey: ["test-question", questionId] });
      toast.success("Test question updated successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to update test question");
    },
  });
};

export const useDeleteTestQuestion = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (questionId: string) => {
      await AxiosWithToken.delete(`${BASE_URL}/test-questions/${questionId}/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["test-questions"] });
      toast.success("Test question deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to delete test question");
    },
  });
};

export const useBulkUploadTestQuestions = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const response = await AxiosWithToken.post(
        `${BASE_URL}/test-questions/bulk-upload/`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["test-questions"] });
      const totalUploaded = data?.data?.total_uploaded || 0;
      const failed = data?.data?.failed || 0;

      if (failed > 0) {
        toast.success(`${totalUploaded} questions uploaded, ${failed} failed`);
      } else {
        toast.success(`${totalUploaded} questions uploaded successfully`);
      }
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to upload questions");
    },
  });
};

// ==================== Aptitude Tests ====================

export const useGetAptitudeTests = (advertisementId?: string, enabled = true) => {
  return useQuery({
    queryKey: ["aptitude-tests", advertisementId],
    queryFn: async () => {
      const url = advertisementId
        ? `${BASE_URL}/aptitude-tests/?advertisement=${advertisementId}`
        : `${BASE_URL}/aptitude-tests/`;
      const response = await AxiosWithToken.get(url);
      return response.data;
    },
    enabled,
  });
};

export const useGetAptitudeTest = (testId: string, enabled = true) => {
  return useQuery({
    queryKey: ["aptitude-test", testId],
    queryFn: async () => {
      const response = await AxiosWithToken.get(`${BASE_URL}/aptitude-tests/${testId}/`);
      return response.data;
    },
    enabled: enabled && !!testId,
  });
};

export const useCreateAptitudeTest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateAptitudeTestForm) => {
      const response = await AxiosWithToken.post(`${BASE_URL}/aptitude-tests/`, data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["aptitude-tests"] });
      toast.success("Aptitude test created successfully");
      return data;
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to create aptitude test");
    },
  });
};

export const useUpdateAptitudeTest = (testId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Partial<CreateAptitudeTestForm>) => {
      const response = await AxiosWithToken.patch(
        `${BASE_URL}/aptitude-tests/${testId}/`,
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aptitude-tests"] });
      queryClient.invalidateQueries({ queryKey: ["aptitude-test", testId] });
      toast.success("Aptitude test updated successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to update aptitude test");
    },
  });
};

export const useAddQuestionToTest = (testId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: AddQuestionToTestForm) => {
      const response = await AxiosWithToken.post(
        `${BASE_URL}/aptitude-tests/${testId}/add-question/`,
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aptitude-test", testId] });
      queryClient.invalidateQueries({ queryKey: ["aptitude-tests"] }); // list's question count / total marks
      toast.success("Question added to test successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to add question to test");
    },
  });
};

export const useRemoveQuestionFromTest = (testId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (questionId: string) => {
      const response = await AxiosWithToken.post(
        `${BASE_URL}/aptitude-tests/${testId}/remove-question/`,
        { question_id: questionId }
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aptitude-test", testId] });
      queryClient.invalidateQueries({ queryKey: ["aptitude-tests"] });
      toast.success("Question removed from test successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to remove question from test");
    },
  });
};

export const usePublishTest = (testId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    // Pass the test id when publishing from a list row: the hook's default id comes
    // from "selected test" state, which is empty unless a test was opened first
    // (that posted to /aptitude-tests//publish/ -> "Not found").
    mutationFn: async (id?: string) => {
      const target = id || testId;
      if (!target) throw new Error("No test selected");
      const response = await AxiosWithToken.post(
        `${BASE_URL}/aptitude-tests/${target}/publish/`
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aptitude-test", testId] });
      queryClient.invalidateQueries({ queryKey: ["aptitude-tests"] });
      toast.success("Test published successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to publish test");
    },
  });
};

export const useGetTestStatistics = (testId: string, enabled = true) => {
  return useQuery({
    queryKey: ["test-statistics", testId],
    queryFn: async () => {
      const response = await AxiosWithToken.get(
        `${BASE_URL}/aptitude-tests/${testId}/statistics/`
      );
      return response.data;
    },
    enabled: enabled && !!testId,
  });
};

// ==================== Test Assignments ====================

export const useGetTestAssignments = (testId?: string, applicantId?: string, enabled = true) => {
  return useQuery({
    queryKey: ["test-assignments", testId, applicantId],
    queryFn: async () => {
      let url = `${BASE_URL}/test-assignments/`;
      const params = new URLSearchParams();
      if (testId) params.append("test", testId);
      if (applicantId) params.append("applicant", applicantId);
      if (params.toString()) url += `?${params.toString()}`;

      const response = await AxiosWithToken.get(url);
      return response.data;
    },
    enabled,
  });
};

export const useGetTestAssignment = (assignmentId: string, enabled = true) => {
  return useQuery({
    queryKey: ["test-assignment", assignmentId],
    queryFn: async () => {
      const response = await AxiosWithToken.get(
        `${BASE_URL}/test-assignments/${assignmentId}/`
      );
      return response.data;
    },
    enabled: enabled && !!assignmentId,
  });
};

export const useBulkAssignTest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: BulkAssignTestForm) => {
      const response = await AxiosWithToken.post(
        `${BASE_URL}/test-assignments/bulk-assign/`,
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["test-assignments"] });
      toast.success("Test assigned to applicants successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to assign test");
    },
  });
};

export const useResendTestLink = (assignmentId: string) => {
  return useMutation({
    mutationFn: async () => {
      const response = await AxiosWithToken.post(
        `${BASE_URL}/test-assignments/${assignmentId}/resend-link/`
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Test link resent successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to resend test link");
    },
  });
};

// ==================== Test Results ====================

export const useGetTestResults = (testId?: string, enabled = true) => {
  return useQuery({
    queryKey: ["test-results", testId],
    queryFn: async () => {
      const url = testId
        ? `${BASE_URL}/test-results/?assignment__test=${testId}&size=500`  // `test` is not a backend filter (returned every test's results)
        : `${BASE_URL}/test-results/`;
      const response = await AxiosWithToken.get(url);
      return response.data;
    },
    enabled,
  });
};

export const useGetTestResult = (resultId: string, enabled = true) => {
  return useQuery({
    queryKey: ["test-result", resultId],
    queryFn: async () => {
      const response = await AxiosWithToken.get(`${BASE_URL}/test-results/${resultId}/`);
      return response.data;
    },
    enabled: enabled && !!resultId,
  });
};

export const useManualGradeTest = (resultId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: ManualGradeTestForm) => {
      const response = await AxiosWithToken.post(
        `${BASE_URL}/test-results/${resultId}/manual-grade/`,
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["test-result", resultId] });
      queryClient.invalidateQueries({ queryKey: ["test-results"] });
      queryClient.invalidateQueries({ queryKey: ["test-assignments"] });
      toast.success("Test graded successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to grade test");
    },
  });
};

export const useExportTestResults = () => {
  return useMutation({
    mutationFn: async (filters?: { test_id?: string; status?: string }) => {
      const params = new URLSearchParams();
      if (filters?.test_id) params.append("test_id", filters.test_id);
      if (filters?.status) params.append("status", filters.status);

      const url = `${BASE_URL}/test-results/export/${params.toString() ? `?${params.toString()}` : ""}`;

      const response = await AxiosWithToken.get(url, {
        responseType: "blob",
      });

      // Create download link
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `test_results_${localISODate()}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      return response.data;
    },
    onSuccess: () => {
      toast.success("Test results exported successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to export test results");
    },
  });
};

// ==================== Test Builder (questions written inside the test) ====================

/** API bodies are wrapped one or two levels deep ({data: {data: {...}}}); return the innermost object. */
export const unwrapApi = (body: any): any => {
  let cur = body;
  for (let i = 0; i < 3 && cur && typeof cur === "object" && cur.data && typeof cur.data === "object" && !Array.isArray(cur.data); i++) {
    cur = cur.data;
  }
  return cur;
};

const apiError = (error: any, fallback: string) => {
  const data = error?.response?.data;
  const inner = data?.data && typeof data.data === "object" ? data.data : data;
  if (inner?.message && typeof inner.message === "string") return inner.message;
  // DRF field errors: {options: ["..."]} / {correct_answer: "..."}
  const fields = inner?.errors || inner;
  if (fields && typeof fields === "object") {
    const first = Object.values(fields).find((v) => typeof v === "string" || Array.isArray(v));
    if (first) return Array.isArray(first) ? String(first[0]) : String(first);
  }
  return fallback;
};

const useInvalidateTest = (testId: string) => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["aptitude-test", testId] });
    queryClient.invalidateQueries({ queryKey: ["aptitude-tests"] });
    queryClient.invalidateQueries({ queryKey: ["test-questions"] });
  };
};

export interface BuilderQuestionInput {
  question_text: string;
  question_type: string;
  options?: { key: string; text: string }[] | null;
  correct_answer?: string | null;
  marks: number;
  section?: string;
  category?: string;
}

export const useCreateQuestionInTest = (testId: string) => {
  const invalidate = useInvalidateTest(testId);
  return useMutation({
    mutationFn: async (data: BuilderQuestionInput) =>
      (await AxiosWithToken.post(`${BASE_URL}/aptitude-tests/${testId}/questions/`, data)).data,
    onSuccess: () => {
      invalidate();
      toast.success("Question added");
    },
    onError: (error: any) => toast.error(apiError(error, "Couldn't add the question")),
  });
};

export const useUpdateQuestionInTest = (testId: string) => {
  const invalidate = useInvalidateTest(testId);
  return useMutation({
    mutationFn: async ({ itemId, data }: { itemId: string; data: Partial<BuilderQuestionInput> }) =>
      (await AxiosWithToken.patch(`${BASE_URL}/aptitude-tests/${testId}/questions/${itemId}/`, data)).data,
    onSuccess: () => {
      invalidate();
      toast.success("Question saved");
    },
    onError: (error: any) => toast.error(apiError(error, "Couldn't save the question")),
  });
};

export const useRemoveQuestionFromBuilder = (testId: string) => {
  const invalidate = useInvalidateTest(testId);
  return useMutation({
    mutationFn: async (questionId: string) =>
      (await AxiosWithToken.post(`${BASE_URL}/aptitude-tests/${testId}/remove-question/`, { question_id: questionId })).data,
    onSuccess: () => {
      invalidate();
      toast.success("Question removed from the test");
    },
    onError: (error: any) => toast.error(apiError(error, "Couldn't remove the question")),
  });
};

export const useReorderTestQuestions = (testId: string) => {
  const invalidate = useInvalidateTest(testId);
  return useMutation({
    mutationFn: async (items: { id: string; section?: string }[]) =>
      (await AxiosWithToken.post(`${BASE_URL}/aptitude-tests/${testId}/reorder/`, { items })).data,
    onSuccess: () => invalidate(),
    onError: (error: any) => toast.error(apiError(error, "Couldn't save the new order")),
  });
};

export const useAddLibraryQuestions = (testId: string) => {
  const invalidate = useInvalidateTest(testId);
  return useMutation({
    mutationFn: async (data: { question_ids: string[]; section?: string }) =>
      (await AxiosWithToken.post(`${BASE_URL}/aptitude-tests/${testId}/add-questions/`, data)).data,
    onSuccess: (data: any) => {
      invalidate();
      toast.success(unwrapApi(data)?.message || data?.message || "Questions added");
    },
    onError: (error: any) => toast.error(apiError(error, "Couldn't add the questions")),
  });
};

export const useImportQuestionsToTest = (testId: string) => {
  const invalidate = useInvalidateTest(testId);
  return useMutation({
    mutationFn: async ({ file, preview }: { file: File; preview: boolean }) => {
      const formData = new FormData();
      formData.append("file", file);
      if (preview) formData.append("preview", "true");
      const response = await AxiosWithToken.post(
        `${BASE_URL}/aptitude-tests/${testId}/import-questions/`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      return response.data;
    },
    onSuccess: (_data, vars) => {
      if (!vars.preview) {
        invalidate();
        toast.success("Questions imported into the test");
      }
    },
    onError: (error: any) => toast.error(apiError(error, "Couldn't read the file")),
  });
};

export const useDuplicateTest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ testId, advertisement, title }: { testId: string; advertisement?: string; title?: string }) =>
      (await AxiosWithToken.post(`${BASE_URL}/aptitude-tests/${testId}/duplicate/`, { advertisement, title })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aptitude-tests"] });
      toast.success("Test copied as a new draft");
    },
    onError: (error: any) => toast.error(apiError(error, "Couldn't copy the test")),
  });
};

export const useUnpublishTest = (testId: string) => {
  const invalidate = useInvalidateTest(testId);
  return useMutation({
    mutationFn: async () => (await AxiosWithToken.post(`${BASE_URL}/aptitude-tests/${testId}/unpublish/`)).data,
    onSuccess: () => {
      invalidate();
      toast.success("Test moved back to draft");
    },
    onError: (error: any) => toast.error(apiError(error, "Couldn't unpublish the test")),
  });
};
