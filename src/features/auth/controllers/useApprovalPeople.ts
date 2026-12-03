import { useMemo } from "react";
import {
  useGetApprovers,
  useGetAuthorizers,
  useGetReviewers,
} from "./userController";

export type TApprovalPersonOption = { label: string; value: string };

/**
 * Normalise the response of users/reviewers|authorizers|approvers/.
 * Backend returns { status, message, data: [users] }, but tolerate
 * plain arrays, { results: [] } and { data: { results: [] } } as well.
 */
export const extractApprovalUsers = (raw: any): any[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.results)) return raw.results;
  if (Array.isArray(raw.data)) return raw.data;
  if (Array.isArray(raw.data?.results)) return raw.data.results;
  return [];
};

export const approvalPersonLabel = (user: any): string => {
  if (!user) return "";
  const name =
    user.full_name ||
    user.name ||
    [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
  return name || user.email || user.username || String(user.id ?? "");
};

export const toApprovalOptions = (users: any[]): TApprovalPersonOption[] =>
  users
    .filter((u) => u && u.id !== undefined && u.id !== null)
    .map((u) => ({ label: approvalPersonLabel(u), value: String(u.id) }));

/**
 * Ensure currently-saved values (edit screens) stay selectable/displayable even
 * if that user is no longer in the authority list. `extra` may be user objects,
 * {label, value} options or raw ids; ids are resolved against `lookupUsers`.
 */
export const withSavedApprovalOptions = (
  options: TApprovalPersonOption[],
  extra: any[] = [],
  lookupUsers: any[] = []
): TApprovalPersonOption[] => {
  const result = [...options];
  const seen = new Set(result.map((o) => o.value));
  extra.forEach((item) => {
    if (item === undefined || item === null || item === "") return;
    let opt: TApprovalPersonOption | null = null;
    if (typeof item === "object") {
      if ("value" in item && "label" in item) {
        opt = { label: String(item.label), value: String(item.value) };
      } else if (item.id !== undefined && item.id !== null) {
        opt = { label: approvalPersonLabel(item), value: String(item.id) };
      }
    } else {
      const id = String(item);
      // lookupUsers may be raw users ({id, first_name...}) or options ({label, value})
      const user = lookupUsers.find((u) => String(u?.id ?? u?.value) === id);
      const label = user ? (user.label !== undefined ? String(user.label) : approvalPersonLabel(user)) : id;
      opt = { label, value: id };
    }
    if (opt && !seen.has(opt.value)) {
      seen.add(opt.value);
      result.push(opt);
    }
  });
  return result;
};

/**
 * Users allowed to review / authorise / approve (permission-filtered by backend).
 */
export const useApprovalPeople = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const reviewersQuery = useGetReviewers({ enabled });
  const authorizersQuery = useGetAuthorizers({ enabled });
  const approversQuery = useGetApprovers({ enabled });

  const reviewers = useMemo(
    () => extractApprovalUsers(reviewersQuery.data),
    [reviewersQuery.data]
  );
  const authorizers = useMemo(
    () => extractApprovalUsers(authorizersQuery.data),
    [authorizersQuery.data]
  );
  const approvers = useMemo(
    () => extractApprovalUsers(approversQuery.data),
    [approversQuery.data]
  );

  const reviewerOptions = useMemo(() => toApprovalOptions(reviewers), [reviewers]);
  const authorizerOptions = useMemo(() => toApprovalOptions(authorizers), [authorizers]);
  const approverOptions = useMemo(() => toApprovalOptions(approvers), [approvers]);

  return {
    reviewers,
    authorizers,
    approvers,
    reviewerOptions,
    authorizerOptions,
    approverOptions,
    isLoadingReviewers: reviewersQuery.isLoading,
    isLoadingAuthorizers: authorizersQuery.isLoading,
    isLoadingApprovers: approversQuery.isLoading,
    isLoading:
      reviewersQuery.isLoading || authorizersQuery.isLoading || approversQuery.isLoading,
  };
};

export default useApprovalPeople;
