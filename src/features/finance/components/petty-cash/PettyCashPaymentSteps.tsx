"use client";

/**
 * What a supervisor-approved petty cash request still needs before it is paid (manual md 595):
 * the Director of Finance's approval, then payment from the float. Shown on approved rows.
 *
 * The request list does not include the Finance approval, so the request's detail is read here.
 */
import { useState } from "react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { confirmDialog } from "@/components/ConfirmDialogHost";
import { useApprovalPeople } from "@/features/auth/controllers/useApprovalPeople";
import GuardedButton from "@/features/finance/components/common/GuardedButton";
import { apiMessage, getMe, naira, okMessage, sameId, shortDate, unwrapAll } from "@/features/finance/utils/financeApi";

export default function PettyCashPaymentSteps({ requestId, amount, onChange }: { requestId: string; amount?: number; onChange?: () => void }) {
  const queryClient = useQueryClient();
  const me = getMe();
  const { authorizers } = useApprovalPeople();
  const [busy, setBusy] = useState(false);
  const { data: pc, refetch } = useQuery<any>({
    queryKey: ["petty-cash-detail", requestId],
    queryFn: async () => unwrapAll((await AxiosWithToken.get(`finance/petty-cash/${requestId}/`)).data),
    refetchOnWindowFocus: false,
  });

  if (!pc || pc.status !== "approved") return null;

  const financeApproved = !!pc.finance_approved_by;
  const financeStep = (pc.workflow_history || []).find((s: any) => s.comments === "Director of Finance approval");
  const financeName = financeStep?.performed_by_details?.name || (sameId(pc.finance_approved_by, me.id) ? "you" : "the Director of Finance");
  const canAuthorise = me.isAdmin || authorizers.some((u: any) => sameId(u.id, me.id));

  const financeBlocked = sameId(pc.created_by, me.id) || sameId(pc.authorized_by_user, me.id)
    ? "You raised or already approved this request, so you can't give the Finance approval too (segregation of duties)."
    : !canAuthorise ? "Only the Director of Finance (authorise permission) can give the Finance approval."
    : null;
  const payBlocked = !financeApproved ? "The Director of Finance must approve this payment after the supervisor before it is paid." : null;

  const act = async (path: string, body: any, success: string) => {
    setBusy(true);
    try {
      const r = await AxiosWithToken.post(`finance/petty-cash/${requestId}/${path}/`, body);
      toast.success(okMessage(r.data, success));
      await refetch();
      queryClient.invalidateQueries({ queryKey: ["petty-cash-detail", requestId] });
      onChange?.();
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const markPaid = async () => {
    const ok = await confirmDialog({
      title: `Pay ${pc.certificate_number || "this request"} from the float?`,
      description: `${amount ? `${naira(amount)} ` : ""}is paid from the petty cash float and posted to the ledger. It cannot be undone here.`,
      confirmText: "Mark paid",
    });
    if (ok) act("mark-paid", {}, "Paid");
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {financeApproved ? (
        <span className="text-xs text-green-700" title={pc.finance_approved_at ? `on ${shortDate(pc.finance_approved_at)}` : undefined}>
          Finance approved by {financeName}
        </span>
      ) : (
        <GuardedButton size="sm" variant="outline" disabled={busy} blockedReason={financeBlocked}
          onClick={() => act("finance-approve", {}, "Approved by Finance")}>
          Finance approval
        </GuardedButton>
      )}
      <GuardedButton size="sm" variant="outline" disabled={busy} blockedReason={payBlocked} onClick={markPaid}>
        Mark paid
      </GuardedButton>
    </div>
  );
}
