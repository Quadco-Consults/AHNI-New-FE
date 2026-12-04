"use client";

/**
 * Sign-off on a completed bank reconciliation: the Finance Manager reviews it (not whoever prepared
 * it), then the Director of Finance approves it (not the preparer or the reviewer). The list does
 * not carry the sign-offs, so the reconciliation's detail is read here.
 */
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { confirmDialog } from "@/components/ConfirmDialogHost";
import { StatusPill } from "@/components/ui/status-pill";
import { useApprovalPeople, approvalPersonLabel } from "@/features/auth/controllers/useApprovalPeople";
import GuardedButton from "@/features/finance/components/common/GuardedButton";
import { apiMessage, getMe, okMessage, sameId, shortDate, unwrapAll } from "@/features/finance/utils/financeApi";

export default function ReconciliationSignoff({ reconciliationId, completedByName }: { reconciliationId: string; completedByName?: string }) {
  const queryClient = useQueryClient();
  const me = getMe();
  const { reviewers, authorizers, approvers } = useApprovalPeople();
  const [busy, setBusy] = useState(false);
  const { data: rec, refetch } = useQuery<any>({
    queryKey: ["bank-reconciliation-detail", reconciliationId],
    queryFn: async () => unwrapAll((await AxiosWithToken.get(`finance/bank-reconciliations/${reconciliationId}/`)).data),
    refetchOnWindowFocus: false,
  });

  const people = useMemo(() => [...reviewers, ...authorizers, ...approvers], [reviewers, authorizers, approvers]);
  const nameOf = (id: any) => {
    if (sameId(id, me.id)) return "you";
    const u = people.find((p: any) => sameId(p.id, id));
    return u ? approvalPersonLabel(u) : "a colleague";
  };

  if (!rec || !rec.completed_by) return null;

  const preparedByMe = sameId(rec.completed_by, me.id);
  const canAuthorise = me.isAdmin || authorizers.some((u: any) => sameId(u.id, me.id));
  const reviewBlocked = preparedByMe ? "You prepared this reconciliation, so someone else must review it (segregation of duties)." : null;
  const approveBlocked = preparedByMe || sameId(rec.reviewed_by, me.id)
    ? "You prepared or reviewed this reconciliation, so you can't approve it (segregation of duties)."
    : !canAuthorise ? "Only the Director of Finance (authorise permission) can approve a bank reconciliation."
    : null;

  const act = async (action: "review" | "approve") => {
    const ok = await confirmDialog({
      title: action === "review" ? "Mark this reconciliation as reviewed?" : "Approve this reconciliation?",
      description: action === "review"
        ? "You confirm you have checked the reconciling items against the statement and the cash book."
        : "This is the Director of Finance's sign-off. It cannot be withdrawn here.",
      confirmText: action === "review" ? "Reviewed" : "Approve",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const r = await AxiosWithToken.post(`finance/bank-reconciliations/${reconciliationId}/${action}/`, {});
      toast.success(okMessage(r.data, action === "review" ? "Reviewed" : "Approved"));
      await refetch();
      queryClient.invalidateQueries({ queryKey: ["bank-reconciliations"] });
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1 text-xs">
      <p className="text-muted-foreground">Prepared by {completedByName || nameOf(rec.completed_by)}</p>
      {rec.reviewed_by ? (
        <p><StatusPill label="Reviewed" tone="blue" /> {nameOf(rec.reviewed_by)} {shortDate(rec.reviewed_datetime)}</p>
      ) : (
        <GuardedButton size="sm" variant="outline" disabled={busy} blockedReason={reviewBlocked} onClick={() => act("review")}>
          Review (Finance Manager)
        </GuardedButton>
      )}
      {rec.approved_by ? (
        <p><StatusPill label="Approved" tone="green" /> {nameOf(rec.approved_by)} {shortDate(rec.approved_datetime)}</p>
      ) : rec.reviewed_by ? (
        <GuardedButton size="sm" disabled={busy} blockedReason={approveBlocked} onClick={() => act("approve")}>
          Approve (Director of Finance)
        </GuardedButton>
      ) : (
        <p className="text-muted-foreground">Director of Finance approves after the review.</p>
      )}
    </div>
  );
}
