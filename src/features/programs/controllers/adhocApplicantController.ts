import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { AxiosError } from "axios";
import { toast } from "sonner";
import {
  IAdhocApplicant,
  TAdhocApplicantCreatePayload,
  IAdhocApplicantFilterParams,
  IShortlistApplicantPayload,
  IRejectApplicantPayload,
  IScheduleInterviewPayload,
  IRecordInterviewPayload,
  IHireApplicantPayload,
} from "../types/adhoc-management";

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

const BASE_URL = "programs/adhoc/applicants/";

/**
 * Transform backend API response to match frontend interface
 * @description Maps backend field names to frontend expected field names
 */
const transformApplicantData = (apiData: any): IAdhocApplicant => {
  // Handle advertisement field - can be either an object or a string ID
  let advertisement = apiData.advertisement_details || apiData.advertisement;

  // If advertisement is a string (ID), create an object with the title from advertisement_title
  if (typeof advertisement === 'string' && apiData.advertisement_title) {
    advertisement = {
      id: advertisement,
      advertisement_number: "",
      position_title: apiData.advertisement_title,
    };
  }

  return {
    ...apiData,
    // Map backend field names to frontend interface
    sur_name: apiData.surname || apiData.sur_name || "",
    email_address: apiData.email || apiData.email_address || "",
    advertisement: advertisement,
    residential_address: apiData.address || apiData.residential_address,
    qualifications: apiData.qualification || apiData.qualifications || "",
    total_experience_years: apiData.years_of_experience ?? apiData.total_experience_years ?? 0,
    applied_at: apiData.application_date || apiData.applied_at || apiData.created_datetime,
    alternative_phone: apiData.alternative_phone || "",
  };
};

// ===== QUERY HOOKS =====

/**
 * Get All Adhoc Applicants (Paginated)
 * @description Fetches list of adhoc job applicants with filtering
 */
export const useGetAllAdhocApplicants = ({
  page = 1,
  size = 20,
  search = "",
  advertisement_id,
  status,
  gender,
  state_of_origin,
  date_from,
  date_to,
  enabled = true,
}: IAdhocApplicantFilterParams) => {
  return useQuery<PaginatedResponse<IAdhocApplicant>>({
    queryKey: [
      "adhocApplicants",
      page,
      size,
      search,
      advertisement_id,
      status,
      gender,
      state_of_origin,
      date_from,
      date_to,
    ],
    queryFn: async () => {
      try {
        const response = await AxiosWithToken.get(BASE_URL, {
          params: {
            page,
            size,
            ...(search && { search }),
            ...(advertisement_id && { advertisement: advertisement_id }),
            ...(status && { status }),
            ...(gender && { gender }),
            ...(state_of_origin && { state_of_origin }),
            ...(date_from && { date_from }),
            ...(date_to && { date_to }),
          },
        });

        // Transform each applicant in the results
        const transformedResults = response.data.data.results.map(transformApplicantData);

        return {
          ...response.data,
          data: {
            ...response.data.data,
            results: transformedResults,
          },
        };
      } catch (error) {
        const axiosError = error as AxiosError;
        throw new Error(
          "Failed to fetch applicants: " +
            ((axiosError.response?.data as any)?.message || axiosError.message)
        );
      }
    },
    enabled: enabled,
    refetchOnWindowFocus: false,
  });
};

/**
 * Get Single Adhoc Applicant
 * @description Fetches detailed information about a specific applicant
 */
export const useGetSingleAdhocApplicant = (
  id: string,
  enabled: boolean = true
) => {
  return useQuery<ApiResponse<IAdhocApplicant>>({
    queryKey: ["adhocApplicant", id],
    queryFn: async () => {
      try {
        const response = await AxiosWithToken.get(`${BASE_URL}${id}/`);
        const transformedData = transformApplicantData(response.data.data);

        return {
          ...response.data,
          data: transformedData,
        };
      } catch (error) {
        const axiosError = error as AxiosError;
        throw new Error(
          "Failed to fetch applicant: " +
            ((axiosError.response?.data as any)?.message || axiosError.message)
        );
      }
    },
    enabled: enabled && !!id,
    refetchOnWindowFocus: false,
  });
};

/**
 * Get Applicants by Advertisement
 * @description Fetches all applicants for a specific advertisement
 */
export const useGetApplicantsByAdvertisement = (
  advertisementId: string,
  {
    page = 1,
    size = 20,
    status,
    enabled = true,
  }: {
    page?: number;
    size?: number;
    status?: string;
    enabled?: boolean;
  } = {}
) => {
  return useQuery<PaginatedResponse<IAdhocApplicant>>({
    queryKey: ["adhocApplicantsByAd", advertisementId, page, size, status],
    queryFn: async () => {
      try {
        const response = await AxiosWithToken.get(BASE_URL, {
          params: {
            page,
            size,
            // the API filters on "advertisement"; "advertisement_id" was ignored, so every
            // advert's applicants came back (and interviews were scheduled for all of them)
            advertisement: advertisementId,
            ...(status && { status }),
          },
        });

        // Transform each applicant in the results
        const transformedResults = response.data.data.results.map(transformApplicantData);

        return {
          ...response.data,
          data: {
            ...response.data.data,
            results: transformedResults,
          },
        };
      } catch (error) {
        const axiosError = error as AxiosError;
        throw new Error(
          "Failed to fetch applicants: " +
            ((axiosError.response?.data as any)?.message || axiosError.message)
        );
      }
    },
    enabled: enabled && !!advertisementId,
    refetchOnWindowFocus: false,
  });
};

/**
 * Get Shortlisted Applicants
 * @description Fetches applicants who have been shortlisted
 */
export const useGetShortlistedApplicants = ({
  page = 1,
  size = 20,
  advertisement_id,
  enabled = true,
}: {
  page?: number;
  size?: number;
  advertisement_id?: string;
  enabled?: boolean;
}) => {
  return useQuery<PaginatedResponse<IAdhocApplicant>>({
    queryKey: ["shortlistedApplicants", page, size, advertisement_id],
    queryFn: async () => {
      try {
        const response = await AxiosWithToken.get(`${BASE_URL}shortlisted/`, {
          params: {
            page,
            size,
            ...(advertisement_id && { advertisement: advertisement_id }),
          },
        });

        // Transform each applicant in the results
        const transformedResults = response.data.data.results.map(transformApplicantData);

        return {
          ...response.data,
          data: {
            ...response.data.data,
            results: transformedResults,
          },
        };
      } catch (error) {
        const axiosError = error as AxiosError;
        throw new Error(
          "Failed to fetch shortlisted applicants: " +
            ((axiosError.response?.data as any)?.message || axiosError.message)
        );
      }
    },
    enabled: enabled,
    refetchOnWindowFocus: false,
  });
};

// ===== MUTATION HOOKS =====

/**
 * Create Adhoc Applicant
 * @description Creates a new adhoc job application
 */
export const useCreateAdhocApplicant = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: TAdhocApplicantCreatePayload) => {
      // Transform frontend field names to match API expectations
      const apiPayload = {
        advertisement: data.advertisement_id,
        surname: data.sur_name,
        other_names: data.other_names,
        email: data.email_address.trim().toLowerCase(),
        phone_number: data.phone_number,
        gender: data.gender,
        date_of_birth: data.date_of_birth,
        state_of_origin: data.state_of_origin,
        lga_of_origin: data.lga_of_origin || "",
        address: data.residential_address || "",
        designation: "", // Not in current form, using empty string
        qualification: data.qualifications,
        years_of_experience: data.total_experience_years,
        assignment_location: data.preferred_location || "",
        health_facility: data.preferred_health_facility || "",
        spoke_site_name: "", // Not in current form
        lga: "", // Not in current form
        lga2: "", // Not in current form
        cluster_ref: data.cluster_ref || null,
        source: data.source,
        recommended_by: data.recommended_by?.trim() || "",
        cover_letter: "", // Not in current form
        additional_info: data.current_employer && data.current_position
          ? `Current Employer: ${data.current_employer}, Current Position: ${data.current_position}, Willing to Relocate: ${data.willing_to_relocate ? 'Yes' : 'No'}`
          : `Willing to Relocate: ${data.willing_to_relocate ? 'Yes' : 'No'}`,
      };

      const response = await AxiosWithToken.post(BASE_URL, apiPayload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicantsByAd"] });
      queryClient.invalidateQueries({ queryKey: ["adhocAdvertisementStats"] });
      toast.success(data.message || "Application submitted successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        (error.response?.data as any)?.message || "Failed to submit application";
      toast.error(errorMessage);
    },
  });
};

/**
 * Update Adhoc Applicant
 * @description Updates an existing adhoc applicant's information
 */
export const useUpdateAdhocApplicant = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Partial<TAdhocApplicantCreatePayload>) => {
      const response = await AxiosWithToken.patch(`${BASE_URL}${id}/`, data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicant", id] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicantsByAd"] });
      toast.success(data.message || "Applicant updated successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        (error.response?.data as any)?.message || "Failed to update applicant";
      toast.error(errorMessage);
    },
  });
};

/**
 * Delete Adhoc Applicant
 * @description Deletes an adhoc applicant
 */
export const useDeleteAdhocApplicant = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await AxiosWithToken.delete(`${BASE_URL}${id}/`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicantsByAd"] });
      queryClient.invalidateQueries({ queryKey: ["adhocAdvertisementStats"] });
      toast.success(data.message || "Applicant deleted successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        (error.response?.data as any)?.message || "Failed to delete applicant";
      toast.error(errorMessage);
    },
  });
};

// ===== ACTION HOOKS =====

/**
 * Shortlist Applicants
 * @description Moves applicants to shortlisted status (bulk action)
 */
export const useShortlistApplicants = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: IShortlistApplicantPayload) => {
      const response = await AxiosWithToken.post(`${BASE_URL}shortlist/`, payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicantsByAd"] });
      queryClient.invalidateQueries({ queryKey: ["shortlistedApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocAdvertisementStats"] });
      toast.success(data.message || "Applicants shortlisted successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        (error.response?.data as any)?.message || "Failed to shortlist applicants";
      toast.error(errorMessage);
    },
  });
};

/**
 * Reject Applicants
 * @description Rejects applicants with reason (bulk action)
 */
export const useRejectApplicants = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: IRejectApplicantPayload) => {
      const response = await AxiosWithToken.post(`${BASE_URL}reject/`, payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicantsByAd"] });
      queryClient.invalidateQueries({ queryKey: ["shortlistedApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocAdvertisementStats"] });
      toast.success(data.message || "Applicants rejected successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        (error.response?.data as any)?.message || "Failed to reject applicants";
      toast.error(errorMessage);
    },
  });
};

/**
 * Schedule Interview
 * @description Schedules an interview for an applicant
 */
export const useScheduleInterview = (applicantId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: IScheduleInterviewPayload) => {
      const response = await AxiosWithToken.post(
        `${BASE_URL}${applicantId}/schedule-interview/`,
        payload
      );
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicant", applicantId] });
      queryClient.invalidateQueries({ queryKey: ["shortlistedApplicants"] });
      toast.success(data.message || "Interview scheduled successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        (error.response?.data as any)?.message || "Failed to schedule interview";
      toast.error(errorMessage);
    },
  });
};

/**
 * Record Interview
 * @description Records interview results for an applicant
 */
export const useRecordInterview = (applicantId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: IRecordInterviewPayload) => {
      const response = await AxiosWithToken.post(
        `${BASE_URL}${applicantId}/record-interview/`,
        payload
      );
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicant", applicantId] });
      queryClient.invalidateQueries({ queryKey: ["shortlistedApplicants"] });
      toast.success(data.message || "Interview recorded successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        (error.response?.data as any)?.message || "Failed to record interview";
      toast.error(errorMessage);
    },
  });
};

/**
 * Hire Applicant
 * @description Hires an applicant and adds them to the adhoc staff database
 */
export const useHireApplicant = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: IHireApplicantPayload) => {
      const response = await AxiosWithToken.post(`${BASE_URL}hire/`, payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicant"] });
      queryClient.invalidateQueries({ queryKey: ["adhocStaffDatabase"] });
      queryClient.invalidateQueries({ queryKey: ["adhocAdvertisementStats"] });
      toast.success(data.message || "Applicant hired successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        (error.response?.data as any)?.message || "Failed to hire applicant";
      toast.error(errorMessage);
    },
  });
};

/**
 * Upload Applicant Document
 * @description Uploads a document for an applicant
 */
export const useUploadApplicantDocument = (applicantId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await AxiosWithToken.post(
        `${BASE_URL}${applicantId}/upload-document/`,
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
      queryClient.invalidateQueries({ queryKey: ["adhocApplicant", applicantId] });
      toast.success(data.message || "Document uploaded successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        (error.response?.data as any)?.message || "Failed to upload document";
      toast.error(errorMessage);
    },
  });
};

/**
 * Delete Applicant Document
 * @description Deletes a document from an applicant's profile
 */
export const useDeleteApplicantDocument = (applicantId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (documentId: string) => {
      const response = await AxiosWithToken.delete(
        `${BASE_URL}${applicantId}/documents/${documentId}/`
      );
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicant", applicantId] });
      toast.success(data.message || "Document deleted successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        (error.response?.data as any)?.message || "Failed to delete document";
      toast.error(errorMessage);
    },
  });
};

/**
 * Update Adhoc Applicant Status (for contract acceptance/rejection)
 * @description Updates the status of an adhoc applicant
 */
export const useUpdateAdhocApplicantStatus = (applicantId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      status: string;
      contract_start_date?: string;
      contract_end_date?: string;
      type?: string;
    }) => {
      const response = await AxiosWithToken.patch(`${BASE_URL}${applicantId}/`, payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicant", applicantId] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicantsByAd"] });
      queryClient.invalidateQueries({ queryKey: ["adhocStaffDatabase"] });
      queryClient.invalidateQueries({ queryKey: ["my-pending-adhoc-interviews"] });
      queryClient.invalidateQueries({ queryKey: ["adhoc-interview-scores"] });
      toast.success(data.message || "Status updated successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        (error.response?.data as any)?.message || "Failed to update status";
      toast.error(errorMessage);
    },
  });
};

/**
 * Select Applicant (INTERVIEWED → SELECTED)
 * @description Marks an interviewed applicant as selected
 */
export const useSelectApplicant = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { applicant_id: string; selection_notes?: string }) => {
      const response = await AxiosWithToken.post(`${BASE_URL}select/`, payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicant"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicantsByAd"] });
      queryClient.invalidateQueries({ queryKey: ["adhocStaffDatabase"] });
      toast.success(data.message || "Applicant selected successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage = (error.response?.data as any)?.message || "Failed to select applicant";
      toast.error(errorMessage);
    },
  });
};

/**
 * Issue Contract (HIRED → CONTRACT_ISSUED)
 * @description Issues a contract to a hired applicant
 */
export const useIssueContract = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { applicant_id: string }) => {
      const response = await AxiosWithToken.post(`${BASE_URL}issue-contract/`, payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicant"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicantsByAd"] });
      queryClient.invalidateQueries({ queryKey: ["adhocStaffDatabase"] });
      toast.success(data.message || "Contract issued successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage = (error.response?.data as any)?.message || "Failed to issue contract";
      toast.error(errorMessage);
    },
  });
};

/**
 * Accept Contract (CONTRACT_ISSUED → APPROVED)
 * @description Marks a contract as accepted by the applicant
 */
export const useAcceptContract = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { applicant_id: string }) => {
      const response = await AxiosWithToken.post(`${BASE_URL}accept-contract/`, payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adhocApplicants"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicant"] });
      queryClient.invalidateQueries({ queryKey: ["adhocApplicantsByAd"] });
      queryClient.invalidateQueries({ queryKey: ["adhocStaffDatabase"] });
      toast.success(data.message || "Contract accepted successfully!");
    },
    onError: (error: AxiosError) => {
      const errorMessage = (error.response?.data as any)?.message || "Failed to accept contract";
      toast.error(errorMessage);
    },
  });
};
