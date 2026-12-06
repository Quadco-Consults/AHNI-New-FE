import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

/** Cash an office holds for a project: opening balance + transfers in - payments out. */
export interface OfficeBalance {
  location_id: string;
  project_id: string;
  currency: string;
  opening_balance: string;
  opening_as_of: string | null;
  transferred: string;
  received: string;
  spent: string;
  balance: string;
  last_transfer_date: string | null;
  last_payment_date: string | null;
}

export interface FundRequestDisbursementRow {
  id: string;
  amount: string;
  currency: string;
  transfer_date: string;
  from_account: string;
  to_account: string;
  reference: string;
  notes: string;
  journal_entry: string | null;
  by: string | null;
}

export interface DisbursementSummary {
  total_requested: string;
  disbursed: string;
  remaining: string;
  office_accounts: { id: string; name: string; number: string }[];
  disbursements: FundRequestDisbursementRow[];
}

export interface DisbursePayload {
  from_account: string;
  to_account?: string;
  amount?: string;
  transfer_date?: string;
  reference?: string;
  notes?: string;
}

// The fund request API wraps every success as { status: "success", message, data }.
const unwrap = (d: any) => (d && d.status === "success" && "data" in d ? d.data : d);

export const apiErrorMessage = (error: any, fallback: string) => {
  const data = error?.response?.data;
  if (!data) return fallback;
  if (typeof data === "string") return data;
  const first = data.detail || data.message || Object.values(data).flat().find((v) => typeof v === "string");
  return (first as string) || fallback;
};

export const useOfficeBalance = (location?: string, project?: string, currency = "NGN") =>
  useQuery<OfficeBalance>({
    queryKey: ["office-balance", location, project, currency],
    queryFn: async () => {
      const res = await AxiosWithToken.get("programs/fund-requests/office-balance/", {
        params: { location, project, currency },
      });
      return unwrap(res.data);
    },
    enabled: !!location && !!project,
    retry: 1,
    refetchOnWindowFocus: false,
  });

export const useFundRequestDisbursements = (fundRequestId?: string) =>
  useQuery<DisbursementSummary>({
    queryKey: ["fund-request-disbursements", fundRequestId],
    queryFn: async () => {
      const res = await AxiosWithToken.get(`programs/fund-requests/${fundRequestId}/disbursements/`);
      return unwrap(res.data);
    },
    enabled: !!fundRequestId,
    retry: 1,
    refetchOnWindowFocus: false,
  });

export const useDisburseFundRequest = (fundRequestId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: DisbursePayload) => {
      const res = await AxiosWithToken.post(`programs/fund-requests/${fundRequestId}/disburse/`, payload);
      return unwrap(res.data) as DisbursementSummary;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fund-request-disbursements", fundRequestId] });
      queryClient.invalidateQueries({ queryKey: ["office-balance"] });
      queryClient.invalidateQueries({ queryKey: ["bank-accounts"] });
    },
  });
};

/** Active bank accounts, for choosing the account money is sent from. */
export const useAllBankAccounts = (currency?: string) =>
  useQuery<{ id: string; account_name: string; account_number: string; currency: string; office?: string | null; current_balance?: string }[]>({
    queryKey: ["bank-accounts", "all", currency],
    queryFn: async () => {
      const res = await AxiosWithToken.get("finance/bank-accounts/", { params: { page_size: 200, is_active: true } });
      const d = res.data?.data ?? res.data;
      const rows = d?.results ?? d ?? [];
      return currency ? rows.filter((a: any) => a.currency === currency) : rows;
    },
    refetchOnWindowFocus: false,
  });

// ----- opening balances: cash each office held per project when the ERP started tracking it -----

export interface OfficeOpeningBalance {
  id: string;
  location: string;
  location_name: string;
  project: string;
  project_name: string;
  project_code: string;
  currency: string;
  amount: string;
  as_of_date: string;
  notes: string;
  updated_datetime?: string;
}

export type OpeningBalancePayload = Pick<OfficeOpeningBalance, "location" | "project" | "currency" | "amount" | "as_of_date" | "notes">;

const rowsOf = (d: any) => {
  const body = d?.data ?? d;
  return body?.results ?? body ?? [];
};

export const useOpeningBalances = () =>
  useQuery<OfficeOpeningBalance[]>({
    queryKey: ["office-opening-balances"],
    queryFn: async () => rowsOf((await AxiosWithToken.get("programs/office-opening-balances/", { params: { page_size: 500 } })).data),
    retry: 1,
    refetchOnWindowFocus: false,
  });

export const useSaveOpeningBalance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: OpeningBalancePayload & { id?: string }) =>
      id
        ? (await AxiosWithToken.patch(`programs/office-opening-balances/${id}/`, payload)).data
        : (await AxiosWithToken.post("programs/office-opening-balances/", payload)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["office-opening-balances"] });
      queryClient.invalidateQueries({ queryKey: ["office-balance"] });
    },
  });
};

export const useDeleteOpeningBalance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await AxiosWithToken.delete(`programs/office-opening-balances/${id}/`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["office-opening-balances"] });
      queryClient.invalidateQueries({ queryKey: ["office-balance"] });
    },
  });
};

/** Offices and projects for the dropdowns. */
export const useOfficeAndProjectOptions = () =>
  useQuery<{ offices: { id: string; name: string }[]; projects: { id: string; label: string }[] }>({
    queryKey: ["office-project-options"],
    queryFn: async () => {
      const [locs, projs] = await Promise.all([
        AxiosWithToken.get("config/locations/", { params: { page_size: 500, size: 500 } }),
        AxiosWithToken.get("projects/", { params: { page_size: 500, size: 500 } }),
      ]);
      const offices = rowsOf(locs.data)
        .map((l: any) => ({ id: l.id, name: l.name }))
        .sort((a: any, b: any) => a.name.localeCompare(b.name));
      const projects = rowsOf(projs.data)
        .map((p: any) => ({ id: p.id, label: p.project_id ? `${p.project_id} — ${p.title}` : p.title }))
        .sort((a: any, b: any) => a.label.localeCompare(b.label));
      return { offices, projects };
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
