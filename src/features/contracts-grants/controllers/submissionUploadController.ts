import useApiManager from "@/constants/mainController";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { AxiosError } from "axios";
import { ISubGrantUploadData } from "../types/contract-management/sub-grant/sub-grant-upload";

// Sub Grant Upload form data type (from modal component)
export interface TSubGrantSubUploadFormData {
  name: string;
  document: FileList | any;
}

// Extended form data interface for creation with sub_grant_submission
interface TSubGrantUploadCreateFormData extends TSubGrantSubUploadFormData {
  sub_grant_submission: string;
}

// API Response interfaces
interface ApiResponse<TData = unknown> {
  status: boolean;
  message: string;
  data: TData;
}

interface PaginatedResponse<T> {
  status: boolean;
  message: string;
  data: {
    paginator: {
      count: number;
      page: number;
      page_size: number;
      total_pages: number;
      next_page_number?: number | null;
      next?: string | null;
      previous?: string | null;
      previous_page_number?: number | null;
    };
    results: T[];
  };
}

// Filter parameters interface
interface SubGrantUploadFilterParams {
  page?: number;
  size?: number;
  search?: string;
  sub_grant_submission?: string;
  enabled?: boolean;
}

const BASE_URL = "/contract-grants/sub-grants/submissions/documents/"; // From original service

// ===== SUB GRANT UPLOAD HOOKS =====

// Get All Sub Grant Uploads (Paginated)
export const useGetAllSubGrantUploads = ({
  page = 1,
  size = 20,
  search = "",
  sub_grant_submission = "",
  enabled = true,
}: SubGrantUploadFilterParams) => {
  return useQuery<PaginatedResponse<ISubGrantUploadData>>({
    queryKey: ["subGrantUploads", page, size, search, sub_grant_submission],
    queryFn: async () => {
      try {
        const response = await AxiosWithToken.get(BASE_URL, {
          params: {
            page,
            size,
            ...(search && { search }),
            ...(sub_grant_submission && { sub_grant_submission }),
          },
        });
        return response.data;
      } catch (error) {
        const axiosError = error as AxiosError;
        throw new Error("Sorry: " + (axiosError.response?.data as any)?.message);
      }
    },
    enabled: enabled,
    refetchOnWindowFocus: false,
  });
};

// Create Sub Grant Upload
export const useCreateSubGrantUpload = () => {
  const { callApi, isLoading, isSuccess, error, data } = useApiManager<
    ISubGrantUploadData,
    Error,
    FormData
  >({
    endpoint: BASE_URL,
    queryKey: ["subGrantUploads"],
    isAuth: true,
    method: "POST",
    contentType: null, // Let browser set Content-Type for FormData
  });

  const createSubGrantUpload = async (formData: FormData) => {
    try {
      return await callApi(formData);
    } catch (error) {
      console.error("Sub grant upload create error:", error);
      throw error;
    }
  };

  return { createSubGrantUpload, data, isLoading, isSuccess, error };
};

// Delete Sub Grant Upload
export const useDeleteSubGrantUpload = (id?: string) => {
  // The row id is usually only known when the delete button is clicked, so it can be passed
  // either here or to the delete function (screens did deleteX(rowId)(), which always crashed).
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const deleteSubGrantUpload = async (rowId?: string) => {
    const target = rowId ?? id;
    if (!target) throw new Error("Nothing selected to delete.");
    setIsLoading(true);
    setError(null);
    try {
      const response = await AxiosWithToken.delete(`/contract-grants/sub-grants/submissions/documents/${target}/`);
      setIsSuccess(true);
      await queryClient.invalidateQueries({ queryKey: ["subGrantUploads"] });
      return response.data as ISubGrantUploadData;
    } catch (e) {
      setError(e);
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  return { deleteSubGrantUpload, isLoading, isSuccess, error };
};

// Legacy exports for backward compatibility with RTK Query naming
export const useGetAllSubGrantUploadsQuery = useGetAllSubGrantUploads;
export const useCreateSubGrantUploadMutation = useCreateSubGrantUpload;
export const useDeleteSubGrantUploadMutation = useDeleteSubGrantUpload;