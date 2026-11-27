import { useQuery } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

export type ClusterOption = { label: string; value: string };

/** Active clusters of one AHNi location (state office), as select options. */
export function useLocationClusters(locationId?: string | null) {
  return useQuery<ClusterOption[]>({
    queryKey: ["location-clusters", locationId],
    enabled: !!locationId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const res = await AxiosWithToken.get(`config/clusters/by-location/${locationId}/`);
      let d: any = res.data;
      while (d && !Array.isArray(d) && !d.results && d.data !== undefined) d = d.data;
      const rows: any[] = Array.isArray(d) ? d : d?.results ?? [];
      return rows.filter((c) => c.is_active !== false).map((c) => ({ label: c.name, value: c.id }));
    },
  });
}
