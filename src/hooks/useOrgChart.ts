/**
 * Organization chart and staff directory hooks (Global Hub).
 * Both endpoints are read-only and open to every signed-in AHNi staff member;
 * they return work-contact fields only.
 */

import { useQuery } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

export interface NamedRef {
  id: string;
  name: string;
}

export interface StaffCard {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  staff_id: string | null;
  email: string;
  phone: string | null;
  profile_picture: string | null;
  position: NamedRef | null;
  department: NamedRef | null;
  location: NamedRef | null;
}

export interface OrgChartUser extends StaffCard {
  supervisor_id: string | null;
  direct_reports_count: number;
}

export interface FilterOption extends NamedRef {
  count: number;
}

export interface StaffDirectoryData {
  results: StaffCard[];
  count: number;
  total: number;
  departments: FilterOption[];
  locations: FilterOption[];
}

/** The API wraps payloads as { data: { data: payload } } (view mixin) or { data: payload }. */
function unwrap<T>(body: any, isPayload: (v: any) => boolean): T | undefined {
  let cur = body;
  for (let i = 0; i < 3 && cur !== undefined && cur !== null; i++) {
    if (isPayload(cur)) return cur as T;
    cur = cur.data;
  }
  return isPayload(cur) ? (cur as T) : undefined;
}

/** All active staff with supervisor ids, for building the chart. */
export const useOrgChart = () => {
  return useQuery<OrgChartUser[]>({
    queryKey: ["org-chart"],
    queryFn: async () => {
      const response = await AxiosWithToken.get("/users/org-chart/");
      return unwrap<OrgChartUser[]>(response.data, Array.isArray) ?? [];
    },
  });
};

export interface StaffDirectoryFilters {
  search?: string;
  department?: string;
  location?: string;
}

/** Staff directory, filtered on the server. */
export const useStaffDirectory = (filters: StaffDirectoryFilters) => {
  const params: Record<string, string> = {};
  if (filters.search) params.search = filters.search;
  if (filters.department) params.department = filters.department;
  if (filters.location) params.location = filters.location;

  return useQuery<StaffDirectoryData>({
    queryKey: ["staff-directory", params],
    queryFn: async () => {
      const response = await AxiosWithToken.get("/users/directory/", { params });
      const data = unwrap<StaffDirectoryData>(
        response.data,
        (v) => !!v && typeof v === "object" && Array.isArray(v.results),
      );
      return data ?? { results: [], count: 0, total: 0, departments: [], locations: [] };
    },
    placeholderData: (prev) => prev,
  });
};
