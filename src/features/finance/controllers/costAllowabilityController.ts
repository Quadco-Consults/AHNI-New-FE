/**
 * Allowable and unallowable costs (AHNi Shared Services Manual v1.8, section 3.17): the cost
 * matrix rules and the prior approvals that costs needing one must have.
 */
import { useQuery } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { apiMessage, listRows } from "../utils/financeApi";

export type AllowabilityStatus = "ALLOWABLE" | "PRIOR_APPROVAL" | "UNALLOWABLE";

export interface CostAllowabilityRule {
  id: string;
  number: number;
  name: string;
  status: AllowabilityStatus;
  /** Prior approval needed only at or above this amount; null = always */
  prior_approval_from: string | null;
  approver: string;
  comment: string;
}

export type PriorApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface CostPriorApproval {
  id: string;
  rule: string;
  rule_name: string;
  project: string;
  budget_line: string | null;
  amount: string;
  purpose: string;
  donor_approval_document: string | null;
  status: PriorApprovalStatus;
  requested_by: string;
  requested_by_name: string | null;
  approved_by: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  created_datetime: string;
}

export const ALLOWABILITY: Record<AllowabilityStatus, { label: string; tone: "green" | "amber" | "red" }> = {
  ALLOWABLE: { label: "Allowable", tone: "green" },
  PRIOR_APPROVAL: { label: "Prior approval", tone: "amber" },
  UNALLOWABLE: { label: "Unallowable", tone: "red" },
};

export const PRIOR_APPROVAL_STATUS: Record<PriorApprovalStatus, { label: string; tone: "amber" | "green" | "red" }> = {
  PENDING: { label: "Pending", tone: "amber" },
  APPROVED: { label: "Approved", tone: "green" },
  REJECTED: { label: "Rejected", tone: "red" },
};

export const useCostAllowabilityRules = () =>
  useQuery<CostAllowabilityRule[]>({
    queryKey: ["cost-allowability-rules"],
    queryFn: async () => {
      try {
        const r = await AxiosWithToken.get("finance/cost-allowability-rules/", { params: { size: 500 } });
        return listRows(r.data?.data ?? r.data);
      } catch (e) {
        throw new Error(apiMessage(e, "The cost rules could not be loaded."));
      }
    },
    refetchOnWindowFocus: false,
  });

export const useCostPriorApprovals = (filters: { status?: string; project?: string; rule?: string }) =>
  useQuery<CostPriorApproval[]>({
    queryKey: ["cost-prior-approvals", filters],
    queryFn: async () => {
      try {
        const r = await AxiosWithToken.get("finance/cost-prior-approvals/", { params: { size: 500, ...filters } });
        return listRows(r.data?.data ?? r.data);
      } catch (e) {
        throw new Error(apiMessage(e, "The prior approvals could not be loaded."));
      }
    },
    refetchOnWindowFocus: false,
  });
